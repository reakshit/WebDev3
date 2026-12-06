# SprintForge — Backend API & Data Contract

This document defines the **REST API contract**, **MongoDB data entities**, and **RBAC authorization rules** expected by the SprintForge React frontend (`client/src/services/apiClient.js`).

It contains **no backend implementation code**—use it as your engineering specification when writing your Node.js, Express.js, and MongoDB/Mongoose backend inside `server/`.

---

## 1. Recommended `server/` Directory Layout

```text
server/
├── src/
│   ├── config/          # DB connection & env validation
│   ├── middleware/      # JWT auth verification, RBAC role guards, error handler
│   ├── models/          # Mongoose schemas (User, Workspace, Project, Sprint, Issue)
│   ├── routes/          # Express route definitions mounted under /api/*
│   ├── controllers/     # Request handlers & business logic
│   └── server.js        # App entry point, CORS setup, /api/health endpoint
├── .env.example
└── package.json
```

---

## 2. Core MongoDB Collections & Fields

### `User`
| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required |
| `email` | String | Required, unique, lowercase |
| `passwordHash` | String | Bcrypt-hashed password (never return in JSON) |
| `role` | Enum | `'admin' \| 'lead' \| 'member' \| 'viewer'` |
| `title` | String | Job title (e.g., `"Full-Stack Engineer"`) |
| `capacityPoints` | Number | Default `18` |
| `status` | Enum | `'active' \| 'invited'` |
| `workspaceId` | ObjectId | Ref -> `Workspace` |
| `createdAt` | Date | Timestamp |

### `Project`
| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId | Ref -> `Workspace` |
| `key` | String | Uppercase prefix (2–5 chars, e.g., `"SF"`) |
| `name` | String | Required |
| `description` | String | Optional summary |
| `color` | String | Tailwind badge class or hex color |
| `leadId` | ObjectId | Ref -> `User` |
| `wipLimits` | Object | `{ todo: Number, in_progress: Number, in_review: Number, done: Number }` |
| `issueCounter` | Number | Auto-increment counter for `SF-101`, `SF-102`, etc. |

### `Sprint`
| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `projectId` | ObjectId | Ref -> `Project` |
| `name` | String | Required |
| `goal` | String | Optional |
| `status` | Enum | `'planned' \| 'active' \| 'completed'` (only 1 `'active'` sprint per project) |
| `startDate` | Date | Required |
| `endDate` | Date | Required |
| `committedPoints` | Number | Snapshot when sprint starts/completes |
| `completedPoints` | Number | Snapshot when sprint completes |

### `Issue`
| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `projectId` | ObjectId | Ref -> `Project` |
| `sprintId` | ObjectId \| null | `null` means Product Backlog |
| `key` | String | Unique per project (e.g., `"SF-104"`) |
| `title` | String | Required |
| `description` | String | Optional |
| `status` | Enum | `'backlog' \| 'todo' \| 'in_progress' \| 'in_review' \| 'done'` |
| `priority` | Enum | `'urgent' \| 'high' \| 'medium' \| 'low'` |
| `type` | Enum | `'feature' \| 'bug' \| 'tech_debt' \| 'design'` |
| `storyPoints` | Number | Fibonacci scale: `1, 2, 3, 5, 8, 13` |
| `assigneeId` | ObjectId \| null | Ref -> `User` |
| `reporterId` | ObjectId | Ref -> `User` |
| `labels` | `[String]` | e.g., `['frontend', 'api']` |
| `dueDate` | String \| null | ISO date `YYYY-MM-DD` |
| `subtasks` | Array | `[{ _id, title: String, completed: Boolean }]` |
| `comments` | Array | `[{ _id, authorId: ObjectId, body: String, createdAt: Date }]` |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |

---

## 3. REST API Endpoints Specification

All protected routes expect `Authorization: Bearer <jwt>` in request headers.

### Health Check
- `GET /api/health`
  - **Auth:** Public
  - **Response (`200`):** `{ "ok": true, "uptime": 123, "database": "connected" }`
  - Used by the **Test /health** button in **Settings → MERN Backend API Connection**.

### Authentication
- `POST /api/auth/register`
  - **Body:** `{ "name", "email", "password", "workspaceName" }`
  - **Response (`201`):** `{ "token": "<jwt>", "user": { ... }, "workspace": { ... } }`
- `POST /api/auth/login`
  - **Body:** `{ "email", "password" }`
  - **Response (`200`):** `{ "token": "<jwt>", "user": { ... } }`
- `GET /api/auth/me`
  - **Auth:** Required
  - **Response (`200`):** `{ "user": { ... } }`

### Projects
- `GET /api/projects` — List all projects in workspace.
- `POST /api/projects` *(Admin, Lead)* — Body: `{ "name", "key", "description", "color" }`.
- `PATCH /api/projects/:projectId` *(Admin, Lead)* — Body: `{ "name", "description", "wipLimits" }`.

### Sprints
- `GET /api/projects/:projectId/sprints` — List sprints for a project.
- `POST /api/projects/:projectId/sprints` *(Admin, Lead)* — Body: `{ "name", "goal", "startDate", "endDate" }`.
- `POST /api/sprints/:sprintId/start` *(Admin, Lead)* — Validate no other sprint is `active` for that project; set status `'active'`.
- `POST /api/sprints/:sprintId/complete` *(Admin, Lead)* — Body: `{ "carryoverTargetSprintId": "<sprintId> | null" }`. Mark sprint `'completed'` and move unfinished issues (`status !== 'done'`) to target sprint or backlog (`null`).

### Issues, Subtasks & Comments
- `GET /api/projects/:projectId/issues` — Optional query params: `?sprintId=&status=&priority=&assigneeId=&search=`.
- `POST /api/projects/:projectId/issues` *(Admin, Lead, Developer)* — Auto-generate `key` using `Project.issueCounter`.
- `PATCH /api/issues/:issueId` *(Admin, Lead, Developer)* — Update fields including Kanban `status` drag-and-drop transitions.
- `DELETE /api/issues/:issueId` *(Admin, Lead)* — Delete issue.
- `POST /api/issues/:issueId/subtasks` *(Admin, Lead, Developer)* — Body: `{ "title" }`.
- `PATCH /api/issues/:issueId/subtasks/:subtaskId` *(Admin, Lead, Developer)* — Body: `{ "completed": Boolean }`.
- `DELETE /api/issues/:issueId/subtasks/:subtaskId` *(Admin, Lead, Developer)*.
- `POST /api/issues/:issueId/comments` *(All roles including Viewer)* — Body: `{ "body" }`.

### Team & RBAC
- `GET /api/team` — List workspace members.
- `POST /api/team/invite` *(Admin, Lead)* — Body: `{ "name", "email", "role", "title", "capacityPoints" }`.
- `PATCH /api/team/:memberId/role` *(Admin, Lead)* — Body: `{ "role" }` (prevent modifying own active session role if only Admin).
- `DELETE /api/team/:memberId` *(Admin, Lead)* — Remove member and unassign their open issues.

### Analytics
- `GET /api/projects/:projectId/analytics` — Return aggregated velocity per sprint, status/priority counts, and per-member active vs completed story points.

---

## 4. Connecting Frontend to Your Backend

1. Start your Express server on port `5000` with CORS enabled for `http://localhost:5173`.
2. Ensure `GET /api/health` returns HTTP `200` JSON.
3. Open SprintForge → **Settings** → **MERN Backend API Connection**, enter your API URL, click **Test /health**, and switch Data Source Mode to **Live Express API**.
4. Wire each method in `client/src/context/WorkspaceContext.jsx` to `apiRequest(...)` from `client/src/services/apiClient.js` when `apiConfig.mode === 'live'`.
