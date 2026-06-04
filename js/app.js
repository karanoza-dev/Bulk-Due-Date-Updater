// ===== State =====
const state = {
  token: '',
  domain: '',
  binderIds: [],
  results: { total: 0, success: 0, failed: 0 },
  processing: false,
  abortController: null
};

// ===== Date Preview =====
document.getElementById('dueDate').addEventListener('change', function() {
  const date = new Date(this.value + 'T00:00:00Z');
  const timestamp = date.getTime();
  document.getElementById('timestampPreview').value = timestamp;
});
document.getElementById('dueDate').dispatchEvent(new Event('change'));

// ===== File Upload Setup =====
const uploadArea = document.getElementById('fileUpload');
uploadArea.addEventListener('dragover', e => {
  e.preventDefault();
  uploadArea.style.borderColor = 'var(--accent-cyan)';
  uploadArea.style.background = '#EFF6FF';
});
uploadArea.addEventListener('dragleave', () => {
  uploadArea.style.borderColor = '';
  uploadArea.style.background = '';
});
uploadArea.addEventListener('drop', async e => {
  e.preventDefault();
  uploadArea.style.borderColor = '';
  uploadArea.style.background = '';
  const file = e.dataTransfer.files[0];
  if (file) {
    document.getElementById('binderFile').files = e.dataTransfer.files;
    await handleFileUpload({ target: { files: [file] } });
  }
});
uploadArea.addEventListener('click', () => document.getElementById('binderFile').click());

// ===== File Upload Handler =====
async function handleFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  const ids = parseIds(text);
  if (ids.length > 0) {
    document.getElementById('binderIds').value = ids.join('\n');
    addLog(`📁 Loaded ${ids.length} binder IDs from file`, 'success');
    showNotification(`Loaded ${ids.length} binder IDs`, 'success');
  }
}

// ===== Parse Binder IDs =====
function parseIds(text) {
  return [...new Set(
    String(text).split(/[\n,\t; ]+/).map(v => v.trim()).filter(v => /^B[a-zA-Z0-9]{10,}$/.test(v))
  )];
}

// ===== Connect to Moxo API =====
async function connectAndFetch() {
  const domain = document.getElementById('domain').value.trim();
  const orgId = document.getElementById('orgId').value.trim();
  const clientId = document.getElementById('clientId').value.trim();
  const clientSecret = document.getElementById('clientSecret').value.trim();
  const email = document.getElementById('email').value.trim();

  if (!domain || !orgId || !clientId || !clientSecret || !email) {
    showNotification('Please fill all credential fields', 'error');
    return;
  }

  let baseUrl = domain.replace(/\/$/, '');
  if (!baseUrl.startsWith('http')) baseUrl = 'https://' + baseUrl;
  state.domain = baseUrl;

  const btn = document.getElementById('connectBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Connecting...';

  try {
    const res = await fetch(`${baseUrl}/v1/core/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        org_id: orgId,
        email: email
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Auth failed (${res.status}): ${err}`);
    }

    const data = await res.json();
    state.token = data.access_token;

    document.getElementById('step2Card').style.display = 'block';
    document.getElementById('step3Card').style.display = 'block';
    clearLog();
    addLog('✅ Connected successfully', 'success');
    addLog(`🔑 Token expires in ${Math.round(data.expires_in / 60)} minutes`, 'muted');
    showNotification('Connected! Ready to update due dates.', 'success');
  } catch (err) {
    showNotification(err.message, 'error');
    addLog(`❌ Connection failed: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-plug me-2"></i>Connect';
  }
}

// ===== Start Bulk Update =====
async function startUpdate() {
  const idsText = document.getElementById('binderIds').value.trim();
  const ids = parseIds(idsText);

  if (ids.length === 0) {
    showNotification('Please enter at least one Binder ID', 'error');
    return;
  }

  if (!state.token) {
    showNotification('Please connect first', 'error');
    return;
  }

  state.binderIds = ids;
  state.results = { total: ids.length, success: 0, failed: 0 };
  state.processing = true;
  state.abortController = new AbortController();

  clearLog();
  updateStats();
  document.getElementById('startBtn').disabled = true;

  const dueDateInput = document.getElementById('dueDate').value;
  const dueDate = new Date(dueDateInput + 'T00:00:00Z').getTime();

  addLog(`🚀 Starting update for ${ids.length} binder(s)...`, 'accent');
  addLog(`📅 New due date: ${dueDateInput} (timestamp: ${dueDate})`, 'muted');

  for (let i = 0; i < ids.length; i++) {
    if (!state.processing) break;

    const binderId = ids[i];
    const progress = Math.round(((i + 1) / ids.length) * 100);
    updateProgress(progress);

    addLog(`[${i + 1}/${ids.length}] Updating ${binderId}...`, 'muted');

    try {
      const res = await fetch(`${state.domain}/v1/${encodeURIComponent(binderId)}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${state.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ due_date: dueDate }),
        signal: state.abortController.signal
      });

      if (res.ok) {
        state.results.success++;
        addLog(`✅ ${binderId} — Updated successfully`, 'success');
      } else {
        const err = await res.text();
        state.results.failed++;
        addLog(`❌ ${binderId} — Failed (${res.status}): ${err}`, 'error');
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        addLog(`⏹️ ${binderId} — Cancelled`, 'warning');
        break;
      }
      state.results.failed++;
      addLog(`❌ ${binderId} — ${err.message}`, 'error');
    }

    updateStats();
    await sleep(200);
  }

  updateProgress(100);
  document.getElementById('startBtn').disabled = false;
  state.processing = false;

  addLog(`\n✅ Done! ${state.results.success} updated, ${state.results.failed} failed`,
    state.results.failed > 0 ? 'warning' : 'success');
  showNotification(
    `Complete: ${state.results.success}/${state.results.total} updated`,
    state.results.failed > 0 ? 'warning' : 'success'
  );
}

// ===== Helpers =====
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function updateStats() {
  document.getElementById('statTotal').textContent = state.results.total;
  document.getElementById('statSuccess').textContent = state.results.success;
  document.getElementById('statFailed').textContent = state.results.failed;
  const pct = state.results.total > 0
    ? Math.round(((state.results.success + state.results.failed) / state.results.total) * 100)
    : 0;
  document.getElementById('statProgress').textContent = pct + '%';
}

function updateProgress(pct) {
  document.getElementById('progressBar').style.width = pct + '%';
}

function addLog(msg, type = 'muted') {
  const container = document.getElementById('logContainer');
  const entry = document.createElement('div');
  entry.className = `log-entry text-${type}`;
  entry.textContent = msg;
  container.appendChild(entry);
  container.scrollTop = container.scrollHeight;
}

function clearLog() {
  document.getElementById('logContainer').innerHTML = '';
}

function showNotification(msg, type = 'info') {
  const el = document.getElementById('notification');
  el.className = `notification-toast ${type}`;
  el.innerHTML = `<i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'} me-2"></i>${msg}`;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

function loadSampleBinders() {
  document.getElementById('binderIds').value = [
    'B6GKrRuVGWDCyRE8U3gIbN2',
    'BRKpmVIz3ZoCiNzu6nuh6tC',
    'Bd8DjgKFJyuLghRrjkncTx5'
  ].join('\n');
  showNotification('Sample binder IDs loaded', 'info');
}

function resetAll() {
  state.token = '';
  state.binderIds = [];
  state.results = { total: 0, success: 0, failed: 0 };
  state.processing = false;
  document.getElementById('step2Card').style.display = 'none';
  document.getElementById('step3Card').style.display = 'none';
  document.getElementById('binderIds').value = '';
  document.getElementById('startBtn').disabled = false;
  clearLog();
  updateStats();
  updateProgress(0);
  showNotification('Reset complete', 'info');
}