# ✨ AI Kanban Board

> **A full-stack, real-time project management application powered by AI**

A modern Kanban board application with live multi-user collaboration, AI-powered task generation and sprint summaries, and drag-and-drop task management. Built on the **PERN** stack (PostgreSQL · Express · React · Node.js) with Socket.IO and Google Gemini.

---

## 🌟 Key Features

| Feature | Description |
|---------|-------------|
| 🤖 **AI Task Generation** | Describe a project goal and Gemini automatically creates actionable Kanban tasks with priorities |
| 🔍 **AI Task Breakdown** | Split any complex task into a sequence of smaller, manageable subtasks |
| 📊 **AI Sprint Summary** | Get an instant Scrum-style board summary: completed items, blockers, risks, and recommendations |
| 🔄 **Real-time Collaboration** | Live updates via Socket.IO — every task move, create, and delete is instantly reflected for all board viewers |
| 👥 **Presence Awareness** | See who else is currently viewing a board in real time |
| 🖱️ **Drag-and-drop** | Move tasks within and between columns using `@dnd-kit` (fractional index positioning) |
| 🗂️ **Board Management** | Create unlimited boards with custom colors; invite team members by email with role-based access |
| 📅 **Calendar View** | Visualize all tasks by due date in a monthly calendar |
| 📋 **My Tasks** | Cross-board task list filtered to the authenticated user |
| ⚡ **Command Palette** | `Cmd+K` / `Ctrl+K` keyboard shortcut for fast board navigation |
| 🔐 **JWT Authentication** | Secure stateless auth with bcrypt password hashing |
| 📱 **Activity Feed** | Real-time audit log of all board actions (task moves, AI generations, member changes) |

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│                                                             │
│   React 19 + Vite + Tailwind CSS v4                        │
│   ┌──────────────┐  ┌──────────────┐  ┌────────────────┐  │
│   │  Pages/UI    │  │  Context &   │  │  Axios API     │  │
│   │  Components  │  │  Hooks       │  │  + Socket.IO   │  │
│   └──────────────┘  └──────────────┘  └────────────────┘  │
└─────────────────────────────────────┬───────────────────────┘
                                      │ HTTP + WebSocket
                                      │
┌─────────────────────────────────────▼───────────────────────┐
│                        SERVER                               │
│                                                             │
│   Node.js + Express                    Socket.IO            │
│   ┌──────────────┐  ┌──────────────┐  ┌────────────────┐  │
│   │  REST API    │  │  Middleware   │  │  Board Rooms   │  │
│   │  Controllers │  │  (Auth/ACL)   │  │  Presence      │  │
│   └──────────────┘  └──────────────┘  └────────────────┘  │
│                            │                    │           │
│              ┌─────────────▼────────────────────▼──────┐   │
│              │           Realtime Module                │   │
│              │  emitToBoard() + logActivity()           │   │
│              └─────────────────────────────────────────┘   │
│                            │                                │
│              ┌─────────────▼────────────┐                  │
│              │       Google Gemini       │                  │
│              │   (generateTasks,         │                  │
│              │    breakdownTask,         │                  │
│              │    summarizeBoard)        │                  │
│              └──────────────────────────┘                  │
└─────────────────────────────────────┬───────────────────────┘
                                      │
                                      │ SQL (pg)
                                      │
┌─────────────────────────────────────▼───────────────────────┐
│                      PostgreSQL                             │
│   users · boards · board_members · columns · tasks          │
│   activities                                                │
└─────────────────────────────────────────────────────────────┘
```

---

## 🗂️ Repository Structure

```
ai-kanban-board-app/
├── .gitignore
│
├── backend/                # Node.js + Express REST API + Socket.IO server
│   ├── README.md           # Full backend documentation
│   ├── index.js            # Entry point
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── config/         # Database pool configuration
│       ├── controllers/    # Route handler logic (auth, board, column, task, AI)
│       ├── db/             # SQL schema, init script, seed data
│       ├── middleware/     # JWT auth guard, board access guard, error handler
│       ├── realtime/       # Socket.IO emit helpers + activity logging
│       ├── routes/         # Express router definitions
│       ├── services/       # Google Gemini AI service
│       ├── socket/         # Socket.IO server initialisation + event handlers
│       └── utils/          # ApiError, asyncHandler, JWT utilities
│
└── frontend/               # React 19 + Vite single-page application
    ├── README.md           # Full frontend documentation
    ├── index.html
    ├── vite.config.js
    ├── package.json
    ├── .env.example
    └── src/
        ├── components/     # UI components (board, AI, layout, ui primitives)
        ├── context/        # AuthContext, BoardsContext
        ├── hooks/          # useBoard, useWorkspace
        ├── lib/            # Axios client, Socket.IO client, utils, mock data
        ├── pages/          # Full page components (Dashboard, BoardPage, etc.)
        └── routes/         # ProtectedRoute HOC
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** >= 18
- **PostgreSQL** database (local or cloud — [Neon](https://neon.tech) is recommended for zero-config cloud Postgres)
- **Google Gemini API key** — [get one free at Google AI Studio](https://aistudio.google.com/app/apikey)

---

### 1. Clone the repository

```bash
git clone <repo-url>
cd ai-kanban-board-app
```

---

### 2. Set up the Backend

```bash
cd backend
npm install

# Copy the environment template
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=5050
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=your-very-long-random-secret-here
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash
```

Initialise the database and (optionally) seed demo data:

```bash
npm run db:init   # creates all tables and indexes
npm run db:seed   # populates demo users, boards, and tasks
```

Start the backend server:

```bash
npm run dev
```

> The API will be running at `http://localhost:5050`

---

### 3. Set up the Frontend

Open a **new terminal** tab:

```bash
cd frontend
npm install

# Copy the environment template
cp .env.example .env
```

The default `.env` is correct for local development:

```env
VITE_API_URL=http://localhost:5050/api
VITE_SOCKET_URL=http://localhost:5050
```

Start the frontend dev server:

```bash
npm run dev
```

> The app will be running at `http://localhost:5173`

---

## 🗄️ Database Schema

```
users
├── id (UUID PK)
├── name, email (unique), password_hash
├── avatar_url, created_at

boards
├── id (UUID PK)
├── title, description, color
├── owner_id → users.id
├── created_at, updated_at

board_members                  (many-to-many junction)
├── board_id → boards.id
├── user_id  → users.id
├── role: owner | admin | member
└── PK (board_id, user_id)

columns
├── id (UUID PK)
├── board_id → boards.id
├── title, position (float — fractional indexing)

tasks
├── id (UUID PK)
├── board_id → boards.id
├── column_id → columns.id
├── title, description
├── priority: low | medium | high | urgent
├── due_date, assignee_id → users.id
├── position (float), created_by → users.id

activities
├── id (UUID PK)
├── board_id → boards.id
├── user_id → users.id
├── action, message, metadata (JSONB)
└── created_at
```

---

## 🌐 API at a Glance

| Group    | Base Path             | Key Endpoints                                        |
|----------|-----------------------|------------------------------------------------------|
| Auth     | `/api/auth`           | `POST /register`, `POST /login`, `GET /me`           |
| Users    | `/api/users`          | `GET /search?q=`                                     |
| Boards   | `/api/boards`         | Full CRUD + members + activity feed                  |
| Columns  | `/api/boards/:id/columns` | Create, update, delete                           |
| Tasks    | `/api/boards/:id/tasks`   | CRUD + move (drag-and-drop) + filters            |
| AI       | `/api/boards/:id/ai`  | `generate-tasks`, `breakdown`, `summary`             |

> See [backend/README.md](./backend/README.md) for the full API reference with request/response examples.

---

## ⚡ Real-time Events

| Event           | Direction         | Description                                  |
|-----------------|-------------------|----------------------------------------------|
| `task:created`  | Server → Client   | New task was created                         |
| `task:updated`  | Server → Client   | Task was edited                              |
| `task:moved`    | Server → Client   | Task was dragged to a new column/position    |
| `task:deleted`  | Server → Client   | Task was removed                             |
| `column:*`      | Server → Client   | Column created, updated, or deleted          |
| `board:*`       | Server → Client   | Board updated or deleted                     |
| `activity:new`  | Server → Client   | New activity entry logged                    |
| `presence:join` | Server → Client   | Another user joined the board                |
| `presence:leave`| Server → Client   | A user left the board                        |
| `presence:sync` | Server → Client   | Current viewers list on room join            |
| `board:join`    | Client → Server   | Subscribe to a board room                    |
| `board:leave`   | Client → Server   | Unsubscribe from a board room                |

---

## 🤖 AI Features

All AI features require a valid `GEMINI_API_KEY` in the backend `.env`.

### Task Generation
Input a project goal (e.g., *"Build a mobile e-commerce app"*) and specify how many tasks to generate. The AI returns structured tasks with titles, descriptions, and suggested priorities. Tasks can be previewed or saved directly to a board column.

### Task Breakdown
Select any existing task and ask the AI to break it down into sequential subtasks. Useful for large or ambiguous tasks that need to be decomposed before assignment.

### Board Summary
One-click sprint summary that analyses the current board state and returns:
- A headline sentence summarising overall progress
- Key completed items
- What's actively in progress
- Risks and blockers
- Recommended next priorities

---

## 🔐 Authentication & Authorization

| Mechanism          | Detail                                                           |
|--------------------|------------------------------------------------------------------|
| Password hashing   | bcrypt with 10 salt rounds                                       |
| Token type         | JWT (HS256), stored in `localStorage`                            |
| Token expiry       | Configurable via `JWT_EXPIRES_IN` (default `7d`)                 |
| Board access       | Role-based — `owner`, `admin`, `member`                          |
| Socket auth        | JWT sent in Socket.IO handshake `auth` object                    |
| SQL injection      | Prevented via `pg` parameterised queries throughout              |

---

## 📚 Documentation

Detailed documentation is available for each application layer:

- 📖 **[Backend README](./backend/README.md)** — REST API reference, Socket.IO events, database schema, middleware, utilities, and setup
- 📖 **[Frontend README](./frontend/README.md)** — Pages, components, hooks, context, API/Socket client, routing, and styling

---

## 🛠️ Tech Stack Summary

### Backend

| Technology         | Purpose                            |
|--------------------|------------------------------------|
| Node.js            | JavaScript runtime                 |
| Express            | HTTP framework and routing         |
| PostgreSQL + `pg`  | Relational database                |
| Socket.IO          | WebSocket real-time events         |
| jsonwebtoken       | JWT signing and verification       |
| bcryptjs           | Password hashing                   |
| @google/genai      | Google Gemini AI SDK               |
| dotenv             | Environment variable loading       |

### Frontend

| Technology             | Purpose                              |
|------------------------|--------------------------------------|
| React 19               | UI framework                         |
| Vite                   | Build tool and dev server            |
| Tailwind CSS v4        | Utility-first styling                |
| React Router DOM v7    | Client-side routing                  |
| Axios                  | HTTP client with interceptors        |
| socket.io-client       | WebSocket real-time client           |
| @dnd-kit               | Accessible drag-and-drop             |
| Framer Motion          | Animations and transitions           |
| Lucide React           | Icon library                         |
| react-hot-toast        | Toast notification system            |
| date-fns               | Date formatting utilities            |

---

## 📝 License

ISC — See [backend/package.json](./backend/package.json) for license details.
