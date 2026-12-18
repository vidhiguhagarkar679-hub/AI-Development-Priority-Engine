# PriorityPilot — AI Development Priority Engine (Upgraded)

React + Vite frontend, Flask backend and SQLite database.

## Included features

- Login, registration, logout, password hashing and profile settings
- Profile photo (browser localStorage)
- Task create, list, status update, delete, search and filters
- TF-IDF + Logistic Regression text classifier when scikit-learn is installed
- Combined priority score (0–100), priority category, confidence and explanation
- Analytics dashboard with priority/status distribution and completion metrics
- Deadline, overdue and high-priority notifications
- Team member directory and task workload view
- Task assignment
- Duplicate-task similarity check using TF-IDF cosine similarity
- Sprint creation and score-ranked task recommendations
- CSV report export (opens in Excel) and browser Print / Save as PDF
- Role-aware task visibility and manager/admin priority override
- Task comments, activity history, attachments (5 MB max)
- Estimated vs actual effort tracking
- Dark mode and responsive UI

## Requirements

- Python 3.11 or 3.12 recommended
- Node.js 20 LTS or newer
- VS Code

## Setup on Windows / PowerShell

### 1. Backend (Terminal 1)

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python app.py
```

If you do not have Python 3.12, use `py -m venv .venv` with a supported Python installation.

Backend: http://127.0.0.1:5000

### 2. Frontend (Terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL, normally http://localhost:5173.

The Vite development server proxies `/api` requests to Flask on port 5000.

## First use

1. Register a user account.
2. For a local demonstration, select a role (Developer, Project Manager or Admin).
3. Create tasks and assign them to a workspace account.
4. Use Analytics, Notifications, Workload, Sprint Planning and Activity from the sidebar.
5. Open a task's message icon to add comments, upload attachments and record actual hours.
6. Project Manager/Admin accounts can override the predicted priority.
7. Export a CSV report from Analytics; CSV files open in Excel. Use Print / Save as PDF for a PDF report.

## Important implementation notes

- The ML model is trained from a small built-in demonstration dataset at backend startup. It proves the TF-IDF + Logistic Regression integration, but is not a production-quality model. Replace the starter examples with a properly labelled historical task dataset and evaluate accuracy, precision, recall and F1-score before relying on predictions.
- If scikit-learn cannot be imported, the API falls back to structured rule-based scoring. `/api/health` reports whether the ML model loaded.
- The score combines severity, customer impact, affected users, deadline urgency, effort and the text-model category. The explanation lists key structured reasons.
- Registration allows selecting a role for a classroom/local demo. This is not secure role provisioning for a public deployment; in production, only an administrator should assign privileged roles.
- The included SQLite database preserves the database from the uploaded project. `database.py` automatically adds new columns and tables when the backend starts. Keep a backup before major changes.
- Profile photos remain in the browser's localStorage. They are not synchronized between devices.
- Attachments are stored in `backend/uploads/`.
- Before public deployment, set a strong `SECRET_KEY`, enable HTTPS, add CSRF protection, restrict CORS, validate upload types, and review authorization and privacy controls.

## Troubleshooting

- If the frontend shows a blank page, check the terminal for the first Vite/Babel error.
- If the API is unavailable, make sure Flask is running on port 5000.
- If the browser shows stale UI, stop Vite with Ctrl+C, run `npm run dev` again, then hard refresh with Ctrl+Shift+R.
