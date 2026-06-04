# 📅 Moxo Bulk Due Date Updater

Update due dates for multiple workspaces in bulk — push overdue flows to the future.

---

## 🎯 What It Does

Connects to Moxo API and updates the due date for multiple workspaces (binders) at once. Perfect for clearing out overdue flows by setting them to a future date like 2030.

---

## 🚀 Quick Start

### 1. Get Your Credentials

You need these from your Moxo account:

- **Domain** — `https://your-org.moxo.com`
- **Org ID** — Found in Moxo admin settings
- **Client ID** — From your API credentials
- **Client Secret** — From your API credentials
- **User Email** — Admin email with API access

### 2. Open the Tool

Open `index.html` in any browser. No server needed.

### 3. Follow the Steps

| Step | What You Do | Result |
|------|-------------|--------|
| **1. Connect** | Enter credentials, click Connect | Authenticates with Moxo API |
| **2. Binders** | Paste binder IDs or upload file | Sets which workspaces to update |
| **3. Set Date** | Pick a future date (default: Dec 31, 2030) | All binders get this due date |
| **4. Update** | Click Start Update, watch progress | Each binder updated one by one |

---

## 📂 Project Structure
moxo-bulk-due-date-updater/
├── index.html # Main application
├── css/
│ └── style.css # Moxo-branded styles
└── js/
└── app.js # App logic & API calls


## 📝 Binder ID Formats Accepted

Paste directly or upload a file with one ID per line:
B6GKrRuVGWDCyRE8U3gIbN2
BRKpmVIz3ZoCiNzu6nuh6tC
Bd8DjgKFJyuLghRrjkncTx5

Or comma-separated: `B6GKrRuV..., BRKpmVIz..., Bd8DjgKF...`

---

## 📅 How the Due Date Works

- Select a date using the date picker
- The tool converts it to a Unix timestamp (milliseconds)
- Each binder is updated via: `POST /v1/{binder_id}` with `{ "due_date": timestamp }`
- Workspaces with future due dates no longer appear as overdue

---

## 🔧 Key Features

- **Bulk update** — Process hundreds of binders at once
- **File upload** — Drag & drop CSV/TXT with binder IDs
- **Date picker** — Simple date selection with timestamp preview
- **Real-time progress** — Stats, progress bar, console log
- **Moxo-branded UI** — Clean, professional interface

---

## ⚠️ Important Notes

- This runs in the browser — credentials are only used for API calls
- For production, consider a backend proxy to protect client secrets
- API rate limits apply — tool adds delays between requests
- The update endpoint is `POST /v1/{binder_id}` with `due_date` in the body

---

## 🐛 Troubleshooting

| Issue | Fix |
|-------|-----|
| "Auth failed" | Check Client ID, Client Secret, and Org ID are correct and different values |
| "Failed to update" | Verify the binder ID exists and you have permission to edit it |
| Date not changing | Make sure the date is in the future and timestamp is correct |
| Connection error | Check your domain URL has `https://` prefix |

---

## 🚀 Deploy to Netlify

1. Drop the project folder into Netlify
2. Done — live URL ready
