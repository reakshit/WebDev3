# SprintForge — Collaborative Project & Sprint Management SaaS

A full-featured React + Tailwind CSS frontend for **SprintForge**, a multi-project agile workspace with drag-and-drop Kanban execution, WIP guardrails, sprint lifecycle & carryover management, live SVG telemetry charts, Role-Based Access Control (RBAC), and a `⌘K` command palette.

> **Academic Note:** Per the capstone assignment guidelines, AI assistance was used exclusively for the React frontend UI/UX. The Node.js / Express / MongoDB backend inside `server/` is left for you to write and connect using the specification in [`BACKEND_API_CONTRACT.md`](./BACKEND_API_CONTRACT.md).

---

## Key Frontend Features

- **Landing Showcase (`/`)** — Editorial product overview with live workspace preview and 1-click Demo launch.
- **Authentication (`/login`, `/register`)** — Split-screen login & workspace signup with validation plus 1-click RBAC demo logins (`Admin`, `Project Lead`, `Developer`, `Viewer`).
- **Executive Overview (`/app/overview`)** — Sprint KPI cards, interactive SVG Burndown chart, assigned tasks queue, status/priority distributions, and live workspace activity feed.
- **Interactive Kanban Board (`/app/board`)** — HTML5 drag-and-drop across `To Do`, `In Progress`, `In Review`, and `Done`, WIP limit warnings, multi-criteria filtering (search, sprint, assignee, priority, type), and quick status dropdowns.
- **Issue Inspector & Subtasks Modal** — Inline-editable issue title & description, interactive subtask checklist with progress bar, label toggles, story points, and threaded comments.
- **Sprints & Backlog (`/app/backlog`)** — Create/start/complete sprints, move issues between Product Backlog and sprints, and triage unfinished carryover items when closing a sprint.
- **Engineering Analytics (`/app/analytics`)** — Multi-sprint Velocity grouped bar chart, Burndown chart, Team Workload & Capacity Matrix, and **CSV Report Export**.
- **Team & RBAC (`/app/team`)** — Invite members, edit team roles, search/filter members, and inspect the 4-role Capability Matrix (`Admin`, `Project Lead`, `Developer`, `Viewer`).
- **Settings & Backend Switcher (`/app/settings`)** — Multi-project creation, Kanban WIP limits configuration, Dark/Light mode toggle, and a **Live Express API Health Tester** (`/api/health`).
- **Global Command Palette (`Cmd/Ctrl + K`)** — Instant search across all issues and workspace routes.

---

## Project Structure

```text
Capstone/
├── client/                     # React + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/         # Custom SVG BurndownChart, VelocityChart, DistributionBar
│   │   │   ├── issues/         # IssueCard, CreateIssueModal, IssueDetailModal
│   │   │   ├── layout/         # AppLayout (sidebar, topbar, notifications, RBAC switcher)
│   │   │   └── ui/             # Avatar, Badge, CommandPalette, Modal, ToastContainer
│   │   ├── context/            # ThemeContext, WorkspaceContext
│   │   ├── data/               # seedData.js (realistic multi-project sandbox data)
│   │   ├── pages/              # Landing, Auth, Overview, Board, Backlog, Analytics, Team, Settings
│   │   ├── services/           # apiClient.js (Mock Sandbox / Live REST switcher)
│   │   └── utils/              # constants.js (RBAC matrix, statuses), formatters.js (CSV export)
│   ├── .env.example
│   └── package.json
├── server/                     # (Your Node.js + Express + MongoDB backend goes here)
├── BACKEND_API_CONTRACT.md     # Data models, REST endpoints & RBAC rules for your backend
└── README.md
```

---

## Running the Frontend Locally

```bash
cd client
npm install
npm run dev
```

Build for production:

```bash
cd client
npm run build
```

---

## Mandatory Capstone Submission Checklist

1. **GitHub Link:** Push both `client/` and your self-written `server/` directory to a public GitHub repository.
2. **Deployment Link:**
   - **Frontend (`client/`):** Deploy to Vercel or Netlify (set Root Directory to `client`, Build Command to `npm run build`, Output Directory to `dist`, and add `VITE_API_URL` pointing to your deployed backend URL).
   - **Backend (`server/`):** Deploy to Render, Railway, or Fly.io with MongoDB Atlas.
3. **Project Documentation (DOCX):** Cover the project story, MERN architecture, RBAC design, features, and development challenges.
4. **LinkedIn Post:** Share screenshots or a short clip highlighting the live Kanban board, telemetry charts, and RBAC matrix.
5. **Project Demo Video (2 Minutes):** Walkthrough `/` -> `/login` -> Overview -> Drag-and-drop Kanban -> Issue Modal -> Sprints/Backlog -> Analytics CSV export -> Team RBAC switcher.
