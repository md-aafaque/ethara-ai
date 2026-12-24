> Take-home assignment for Ethara AI (May 2026). Time-boxed; known limitations below.
>
> **Not currently deployed.** The screenshots are from a local run; to try it yourself, see [Running Locally](#-running-locally). The access checks, the tests and some interface bugs were fixed after the assignment, in December 2026.

# Team Task Manager

A full-stack team task manager: teams with admin and member roles, projects, and a Kanban board with assignees.

![Project board with To Do, In Progress and Done columns](docs/screenshots/board.png)

| Dashboard | Team members |
|---|---|
| ![Dashboard with task counts and the signed-in user's tasks](docs/screenshots/dashboard.png) | ![Team page with members and their roles](docs/screenshots/team.png) |

## 🚀 Features

- **Multi-Tenant Team Support**: Create and manage multiple teams.
- **Hierarchical RBAC**: Access is scoped at the Team level (ADMIN vs. MEMBER).
- **Project Management**: Organize work into projects within teams.
- **Kanban Board**: Interactive task tracking with status-based columns.
- **Dynamic Dashboard**: Real-time KPIs including total, completed, and overdue tasks.
- **Personalized View**: "My Tasks" view for tracking individual assignments.
- **Secure Authentication**: JWT-based auth with password hashing.

## 🛠 Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide React.
- **Backend**: Express.js, TypeScript, Node.js.
- **ORM**: Prisma with PostgreSQL.
- **Validation**: Zod.
- **Deployment**: Railway.

## 🏗 Architecture

The project follows a clean, decoupled architecture:
- **Services**: Contain business logic and data access.
- **Controllers**: Handle HTTP requests and responses.
- **Middleware**: Manage authentication, RBAC, and request validation.
- **Context**: (Frontend) Manages global state like the active team.

## 🏃 Running Locally

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL database

### 2. Setup Backend
```bash
cd server
npm install
cp .env.example .env # Update with your DATABASE_URL and JWT_SECRET
npx prisma migrate dev --name init
npm run dev
```

### 3. Setup Frontend
```bash
cd web
npm install
npm run dev
```
Visit `http://localhost:3000` to see the app.

### 4. Run the Tests
The tests call the API against the database in `server/.env` and remove only what they create.
```bash
cd server
npm test
```

## 🚢 Deployment (Railway)

1. Connect your GitHub repository to Railway.
2. Provision a PostgreSQL database.
3. Set environment variables:
   - **Backend**: `DATABASE_URL`, `JWT_SECRET`, `PORT=4000`, `CORS_ORIGIN`.
   - **Frontend**: `NEXT_PUBLIC_API_URL`.
4. Railway will automatically detect the `package.json` in each directory and deploy.

## ⚠️ Known Limitations
- The "Add Task" form only has a title and an assignee. Priorities, due dates and descriptions can only be set through the API, as was done for the screenshots.
- Real-time updates (WebSockets) are not yet implemented.
- No email notifications for task assignments.
- File attachments are not supported in this version.
