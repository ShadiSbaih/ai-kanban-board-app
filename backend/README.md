# 🗂️ AI Kanban Board — Backend

> **Node.js + Express + PostgreSQL + Socket.IO + Google Gemini API**

The REST API and real-time server that powers the AI Kanban Board application. Built on the **PERN** stack (PostgreSQL · Express · React · Node), enriched with Socket.IO for live collaboration and the Google Gemini API for AI-driven features.

---

## 📋 Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Getting Started](#getting-started)
4. [Environment Variables](#environment-variables)
5. [Database](#database)
6. [REST API Reference](#rest-api-reference)
   - [Health](#health)
   - [Auth](#auth)
   - [Users](#users)
   - [Boards](#boards)
   - [Columns](#columns)
   - [Tasks](#tasks)
   - [AI Features](#ai-features)
7. [Socket.IO Events](#socketio-events)
8. [Middleware](#middleware)
9. [Services & Utilities](#services--utilities)
10. [Error Handling](#error-handling)
11. [NPM Scripts](#npm-scripts)

---

## ⚙️ Tech Stack

| Layer            | Technology                          | Version  |
|------------------|-------------------------------------|----------|
| Runtime          | Node.js                             | >= 18    |
| Framework        | Express                             | ^4.21    |
| Database driver  | `pg` (node-postgres)                | ^8.13    |
| Auth             | `jsonwebtoken` + `bcryptjs`         | —        |
| Real-time        | Socket.IO                           | ^4.8     |
| AI               | Google Gemini (`@google/genai`)     | ^0.1     |
| Config           | `dotenv`                            | ^16      |
| CORS             | `cors`                              | ^2.8     |

---

## 📁 Project Structure

```
backend/
├── index.js                  # App entry point — Express + HTTP server + Socket.IO bootstrap
├── package.json
├── .env                      # Local secrets (never committed)
├── .env.example              # Template — copy to .env and fill in values
└── src/
    ├── config/
    │   └── db.js             # PostgreSQL pool, query helper, withTransaction helper
    ├── db/
    │   ├── schema.sql        # Full DDL — all tables, indexes, extensions
    │   ├── init.js           # One-shot script: applies schema.sql to the database
    │   └── seed.js           # Development seed data (demo users, boards, tasks)
    ├── middleware/
    │   ├── auth.js           # requireAuth — JWT Bearer token validation
    │   ├── boardAccess.js    # requireBoardAccess — per-request board membership check
    │   └── errorHandler.js   # Global 404 + error handler (JSON responses)
    ├── controllers/
    │   ├── authController.js    # register / login / me
    │   ├── boardController.js   # CRUD boards + members + activity feed
    │   ├── columnController.js  # CRUD columns (position-aware)
    │   ├── taskController.js    # CRUD tasks + move (drag-and-drop)
    │   ├── aiController.js      # AI task generation / breakdown / board summary
    │   └── userController.js    # User search
    ├── routes/
    │   ├── index.js          # Root router — mounts /auth, /boards, /users
    │   ├── authRoutes.js     # POST /auth/register, /auth/login, GET /auth/me
    │   ├── boardRoutes.js    # All /boards/** routes (boards, columns, tasks, AI)
    │   └── userRoutes.js     # GET /users/search
    ├── realtime/
    │   └── index.js          # emitToBoard(), logActivity() — shared Socket.IO helpers
    ├── services/
    │   └── aiService.js      # Gemini API client — generateTasks, breakdownTask, summarizeBoard
    ├── socket/
    │   └── index.js          # Socket.IO server init, auth middleware, event handlers
    └── utils/
        ├── ApiError.js       # Custom error class with static factory methods
        ├── asyncHandler.js   # Wraps async route handlers to forward errors
        └── jwt.js            # signToken / verifyToken helpers
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18
- A **PostgreSQL** database (local or cloud — [Neon](https://neon.tech) works great)
- A **Google Gemini API key** (for AI features)

### Installation

```bash
# 1. Install dependencies
cd backend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — fill in DATABASE_URL, JWT_SECRET, GEMINI_API_KEY

# 3. Initialise the database schema
npm run db:init

# 4. (Optional) Seed with demo data
npm run db:seed

# 5. Start the development server (auto-restarts on file changes)
npm run dev
```

The server will be available at **http://localhost:5050**.

---

## 🔑 Environment Variables

Copy `.env.example` → `.env` and populate the following variables:

| Variable         | Description                                              | Default / Example                                |
|------------------|----------------------------------------------------------|--------------------------------------------------|
| `PORT`           | Port the HTTP server listens on                          | `5050`                                           |
| `NODE_ENV`       | `development` or `production`                            | `development`                                    |
| `CLIENT_URL`     | Frontend origin — used for CORS and Socket.IO allowlist  | `http://localhost:5173`                          |
| `DATABASE_URL`   | PostgreSQL connection string (supports SSL)              | `postgresql://user:pass@host/db?sslmode=require` |
| `JWT_SECRET`     | Secret for signing JWTs — use a long random string       | `replace-with-a-long-random-secret`              |
| `JWT_EXPIRES_IN` | JWT expiry duration                                      | `7d`                                             |
| `GEMINI_API_KEY` | Google Gemini API key                                    | `your-gemini-api-key`                            |
| `GEMINI_MODEL`   | Gemini model identifier                                  | `gemini-2.0-flash`                               |

> **Never commit `.env` to version control.** It is already listed in `.gitignore`.

---

## 🗄️ Database

### Schema Overview

All tables use **UUID primary keys** (generated via `pgcrypto`'s `gen_random_uuid()`).

```
users
  id · name · email (unique) · password_hash · avatar_url · created_at

boards
  id · title · description · color · owner_id → users.id · created_at · updated_at

board_members             (many-to-many: users to boards)
  board_id → boards.id · user_id → users.id · role (owner|admin|member) · joined_at
  PRIMARY KEY (board_id, user_id)

columns
  id · board_id → boards.id · title · position (float, fractional indexing) · created_at

tasks
  id · board_id → boards.id · column_id → columns.id
  title · description · priority (low|medium|high|urgent) · due_date
  assignee_id → users.id · position (float) · created_by → users.id
  created_at · updated_at

activities
  id · board_id → boards.id · user_id → users.id
  action · message · metadata (JSONB) · created_at
```

### Fractional Indexing

Column and task **`position`** values are **floating-point numbers** (increments of 1000). When a card is moved between two existing positions, the new position is assigned a value between them — avoiding the need to renumber the entire list.

### Indexes

```sql
idx_boards_owner      ON boards(owner_id)
idx_columns_board     ON columns(board_id)
idx_tasks_board       ON tasks(board_id)
idx_tasks_column      ON tasks(column_id)
idx_tasks_assignee    ON tasks(assignee_id)
idx_members_user      ON board_members(user_id)
idx_activities_board  ON activities(board_id, created_at DESC)
```

### Database Scripts

| Script          | Command            | Description                              |
|-----------------|--------------------|------------------------------------------|
| Apply schema    | `npm run db:init`  | Runs `schema.sql` against the database   |
| Seed demo data  | `npm run db:seed`  | Inserts sample users, boards, and tasks  |

---

## 🌐 REST API Reference

**Base URL:** `http://localhost:5050/api`

All protected routes require:

```
Authorization: Bearer <jwt_token>
```

All responses and request bodies are **JSON**. Errors follow the shape:

```json
{ "error": "Human-readable message" }
```

---

### Health

| Method | Path          | Auth | Description                    |
|--------|---------------|------|--------------------------------|
| `GET`  | `/api/health` | No   | Returns `{ "status": "ok" }`  |

---

### Auth

| Method | Path                 | Auth | Description                               |
|--------|----------------------|------|-------------------------------------------|
| `POST` | `/api/auth/register` | No   | Register a new user, returns JWT + user   |
| `POST` | `/api/auth/login`    | No   | Authenticate, returns JWT + user          |
| `GET`  | `/api/auth/me`       | Yes  | Return the currently authenticated user   |

**`POST /api/auth/register` — Request body:**

```json
{ "name": "Alice", "email": "alice@example.com", "password": "secret123" }
```

**Response 201:**

```json
{
  "user": { "id": "...", "name": "Alice", "email": "alice@example.com", "avatar_url": null, "created_at": "..." },
  "token": "eyJ..."
}
```

---

### Users

| Method | Path                | Auth | Description                              |
|--------|---------------------|------|------------------------------------------|
| `GET`  | `/api/users/search` | Yes  | Search users by name/email — `?q=alice`  |

---

### Boards

All board routes require authentication. Routes targeting a specific board also require **board membership**.

| Method   | Path                                       | Role required  | Description                                        |
|----------|--------------------------------------------|----------------|----------------------------------------------------|
| `GET`    | `/api/boards`                              | Member         | List all boards the user owns or belongs to        |
| `POST`   | `/api/boards`                              | —              | Create a new board (auto-creates 4 default columns)|
| `GET`    | `/api/boards/:boardId`                     | Member         | Full board data: board + columns + tasks + members |
| `PATCH`  | `/api/boards/:boardId`                     | Member         | Update board title / description / color           |
| `DELETE` | `/api/boards/:boardId`                     | Owner only     | Permanently delete a board                         |
| `GET`    | `/api/boards/:boardId/activity`            | Member         | Activity feed (`?limit=30`, max 100)               |
| `POST`   | `/api/boards/:boardId/members`             | Owner / Admin  | Add a member by email                              |
| `DELETE` | `/api/boards/:boardId/members/:userId`     | Owner / Admin  | Remove a member                                    |

**`GET /api/boards/:boardId` — Response 200:**

```json
{
  "board":   { "id": "...", "title": "...", "color": "..." },
  "columns": [ { "id": "...", "title": "Todo",        "position": 1000 } ],
  "tasks":   [ { "id": "...", "title": "...", "column_id": "...", "assignee_name": "Alice" } ],
  "members": [ { "id": "...", "name": "Alice", "role": "owner" } ],
  "role":    "owner"
}
```

---

### Columns

| Method   | Path                                        | Description                       |
|----------|---------------------------------------------|-----------------------------------|
| `POST`   | `/api/boards/:boardId/columns`              | Add a new column to a board       |
| `PATCH`  | `/api/boards/:boardId/columns/:columnId`    | Update column title or position   |
| `DELETE` | `/api/boards/:boardId/columns/:columnId`    | Delete a column (cascades tasks)  |

---

### Tasks

| Method   | Path                                                  | Description                              |
|----------|-------------------------------------------------------|------------------------------------------|
| `GET`    | `/api/boards/:boardId/tasks`                          | List tasks (supports filters below)      |
| `POST`   | `/api/boards/:boardId/tasks`                          | Create a task                            |
| `PATCH`  | `/api/boards/:boardId/tasks/:taskId`                  | Update task fields                       |
| `PATCH`  | `/api/boards/:boardId/tasks/:taskId/move`             | Move task to another column / position   |
| `DELETE` | `/api/boards/:boardId/tasks/:taskId`                  | Delete a task                            |

**Query filters for `GET /tasks`:**

| Parameter  | Type   | Description                                          |
|------------|--------|------------------------------------------------------|
| `priority` | string | Filter by `low`, `medium`, `high`, or `urgent`       |
| `assignee` | UUID   | Filter by assignee user ID                           |
| `column`   | UUID   | Filter by column ID                                  |
| `q`        | string | Full-text search on title/description (ILIKE)        |

**`POST /api/boards/:boardId/tasks` — Request body:**

```json
{
  "column_id":   "<uuid>",
  "title":       "Implement login page",
  "description": "Build the React login form with validation",
  "priority":    "high",
  "due_date":    "2025-12-31T00:00:00.000Z",
  "assignee_id": "<uuid>"
}
```

**`PATCH /api/boards/:boardId/tasks/:taskId/move` — Request body:**

```json
{ "column_id": "<uuid>", "position": 1500.0 }
```

---

### AI Features

All AI endpoints require board membership. The `GEMINI_API_KEY` environment variable must be configured.

| Method | Path                                        | Description                                         |
|--------|---------------------------------------------|-----------------------------------------------------|
| `POST` | `/api/boards/:boardId/ai/generate-tasks`    | Generate Kanban tasks from a project goal           |
| `POST` | `/api/boards/:boardId/ai/breakdown`         | Break a task down into sequential subtasks          |
| `POST` | `/api/boards/:boardId/ai/summary`           | Generate a sprint/board summary                     |

**`POST .../ai/generate-tasks` — Request body:**

```json
{
  "goal":      "Build a customer onboarding portal",
  "count":     8,
  "column_id": "<uuid>"
}
```

- If `column_id` is provided, generated tasks are **persisted** to the database and `"persisted": true` is returned.
- If omitted, a **preview** of tasks is returned (`"persisted": false`) without writing to the database.

**`POST .../ai/summary` — Response 200:**

```json
{
  "summary": {
    "headline":        "Sprint progressing well with 60% completion.",
    "completed":       ["Implement login", "Set up CI/CD"],
    "inProgress":      ["Build board UI", "Add drag-and-drop"],
    "risks":           ["3 tasks overdue in Review column"],
    "recommendations": ["Prioritize code review to unblock Done items"]
  }
}
```

---

## ⚡ Socket.IO Events

**Connection URL:** `ws://localhost:5050`

Authentication is performed via the `auth` handshake option:

```js
const socket = io("http://localhost:5050", {
  auth: { token: "<jwt>" },
  transports: ["websocket"],
});
```

### Client → Server

| Event             | Payload                    | Description                                     |
|-------------------|----------------------------|-------------------------------------------------|
| `board:join`      | `boardId: string`          | Join a board room (validates membership in DB)  |
| `board:leave`     | `boardId: string`          | Leave a board room                              |
| `presence:cursor` | `{ boardId, x, y }`       | Broadcast cursor position to other viewers      |

### Server → Client

| Event             | Payload                                       | Trigger                                         |
|-------------------|-----------------------------------------------|-------------------------------------------------|
| `task:created`    | Full task object                              | Task created via REST API                       |
| `task:updated`    | Full task object                              | Task updated via REST API                       |
| `task:moved`      | Full task object (new column + position)      | Task moved via REST API                         |
| `task:deleted`    | `{ id: string }`                              | Task deleted via REST API                       |
| `column:created`  | Full column object                            | Column created via REST API                     |
| `column:updated`  | Full column object                            | Column updated via REST API                     |
| `column:deleted`  | `{ id: string }`                              | Column deleted via REST API                     |
| `board:updated`   | Full board object                             | Board metadata updated via REST API             |
| `board:deleted`   | `{ id: string }`                              | Board deleted via REST API                      |
| `activity:new`    | Full activity object                          | Any board activity logged                       |
| `presence:join`   | `{ user: { id, name }, boardId }`            | Another user joined the board room              |
| `presence:leave`  | `{ user: { id, name }, boardId? }`           | Another user left the board room                |
| `presence:sync`   | `{ boardId, users: [{ id, name }] }`         | Current active viewers (sent on `board:join`)   |
| `presence:cursor` | `{ user: { id, name }, x, y }`              | Another viewer's cursor moved                   |

---

## 🔐 Middleware

### `requireAuth` (`src/middleware/auth.js`)

Validates the `Authorization: Bearer <token>` header. On success, attaches `req.user = { id, email, name }`. On failure, throws `401 Unauthorized`.

### `requireBoardAccess` (`src/middleware/boardAccess.js`)

Looks up the board from `:boardId`. Verifies the authenticated user is the owner or a member. On success, attaches:

```js
req.board = { id, owner_id, role }  // role: "owner" | "admin" | "member"
```

### `errorHandler` (`src/middleware/errorHandler.js`)

Global Express error handler. Converts `ApiError` instances and unexpected errors to structured JSON responses with the correct HTTP status code.

---

## 🛠️ Services & Utilities

### `src/services/aiService.js`

Wraps the Google Gemini API. All prompts request **pure JSON** responses and include a robust parser (`extractJson`) that handles fenced code blocks and raw JSON.

| Export           | Description                                          |
|------------------|------------------------------------------------------|
| `generateTasks`  | Breaks a project goal into actionable Kanban tasks   |
| `breakdownTask`  | Splits a task title/description into subtasks        |
| `summarizeBoard` | Produces a sprint summary from the board snapshot    |

### `src/config/db.js`

| Export              | Description                                              |
|---------------------|----------------------------------------------------------|
| `pool`              | Raw `pg.Pool` instance                                   |
| `query(sql, args)`  | Wrapper around `pool.query()` — use for all DB calls     |
| `withTransaction`   | Wraps a callback in `BEGIN / COMMIT / ROLLBACK`          |

### `src/realtime/index.js`

| Export                 | Description                                                          |
|------------------------|----------------------------------------------------------------------|
| `setIo(instance)`      | Stores the Socket.IO instance (called once at boot)                  |
| `emitToBoard(...)`     | Broadcasts an event to all sockets in the board's room               |
| `logActivity({...})`   | Inserts an activity row and emits `activity:new` to the board room   |
| `boardRoom(boardId)`   | Returns the room name string `board:<boardId>`                       |

### `src/utils/ApiError.js`

```js
ApiError.badRequest("msg")   // 400
ApiError.unauthorized("msg") // 401
ApiError.forbidden("msg")    // 403
ApiError.notFound("msg")     // 404
ApiError.conflict("msg")     // 409
```

---

## ❌ Error Handling

| HTTP Status | Meaning                                       |
|-------------|-----------------------------------------------|
| `400`       | Bad request / missing required fields         |
| `401`       | Missing or invalid JWT                        |
| `403`       | Authenticated but not authorized              |
| `404`       | Resource not found                            |
| `409`       | Conflict (e.g., email already registered)     |
| `429`       | Gemini API quota exceeded                     |
| `502`       | AI response parse failure                     |
| `503`       | Gemini API key not configured                 |
| `500`       | Unexpected server error                       |

---

## 📦 NPM Scripts

| Script    | Command           | Description                                       |
|-----------|-------------------|---------------------------------------------------|
| `start`   | `npm start`       | Start the server in production mode               |
| `dev`     | `npm run dev`     | Start with `--watch` (auto-restart on file change)|
| `db:init` | `npm run db:init` | Apply `schema.sql` to the configured database     |
| `db:seed` | `npm run db:seed` | Populate the database with sample/demo data       |

---

## 🔒 Security Notes

- Passwords are hashed with **bcrypt** (10 rounds) — plain-text passwords are never stored.
- JWTs are signed with `HS256` and expire after `JWT_EXPIRES_IN` (default `7d`).
- Board access is validated on **every protected request** via `requireBoardAccess`.
- Socket.IO connections are authenticated via JWT in the `auth` handshake object.
- All SQL uses **parameterised queries** via `pg` — no raw string interpolation.
- SSL is enforced for the database connection (cloud-compatible via `rejectUnauthorized: false`).
