# NextStep — Job Application Tracker

A responsive full-stack job application tracker built with **HTML, CSS, and vanilla JavaScript** on the frontend, powered by a **Node.js, Express, and MongoDB** backend with **JWT authentication**.

## Features

- **Dashboard:** Live totals for `Applied`, `Interview`, `Offer`, and `Rejected`, upcoming interviews, and recommended next steps.
- **Kanban Board:** Four-stage pipeline with drag-and-drop between columns plus an accessible status dropdown for touch and keyboard users.
- **Workflow Rules:** Enforces valid stage transitions (`Applied → Interview | Rejected`, `Interview → Offer | Rejected`) on both frontend and backend, blocking invalid moves with clear explanations.
- **Add / Edit & Details Drawer:** Validated application form (company, role, job link, date applied, status, next step, notes) and a slide-over details panel with a chronological status history timeline.
- **Search, Filter & Sort:** Search by company or role, filter by status, and sort by date applied.
- **Light & Dark Mode:** Theme toggle persisted in `localStorage` with `prefers-color-scheme` support.
- **Authentication & Sample Data:** Sign up / sign in with JWT auth, plus a one-click **Load 6 Sample Applications** option on an empty board.

## Project Structure

```text
job-tracker/
├── frontend/
│   ├── index.html          # Semantic HTML for auth, dashboard, Kanban, modals & drawer
│   ├── css/styles.css      # Mobile-first responsive CSS with light/dark theme variables
│   └── js/
│       ├── api.js          # Async fetch() API client & transition rules
│       └── app.js          # UI state, drag-and-drop, validation & rendering
├── server/
│   ├── config/
│   │   ├── db.js           # MongoDB connection
│   │   └── controllers/    # Auth & job application controllers
│   ├── middlewares/        # JWT auth & error handling
│   ├── models/             # Mongoose User & Job schemas
│   ├── routes/             # /api/users & /api/jobs routes
│   ├── utils/              # JWT token helper
│   └── server.js           # Express server serving APIs + frontend/
├── .gitignore
└── README.md
```

## Getting Started

1. **Install server dependencies:**
   ```powershell
   cd server
   npm install
   ```

2. **Configure environment variables:**
   Create `server/.env` with:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   NODE_ENV=development
   ```

3. **Start the application:**
   ```powershell
   npm start
   ```
   Open `http://localhost:5000` in your browser, create an account, and start tracking applications.
