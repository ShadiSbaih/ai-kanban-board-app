# 🎨 AI Kanban Board — Frontend

> **React 19 + Vite + Tailwind CSS v4 + Socket.IO Client + Framer Motion**

The client-side application for the AI Kanban Board. A feature-rich, real-time project management interface with AI-powered task generation, drag-and-drop, live collaboration, and a polished dark-mode UI.

---

## 📋 Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Getting Started](#getting-started)
4. [Environment Variables](#environment-variables)
5. [Pages](#pages)
6. [Components](#components)
7. [State Management & Context](#state-management--context)
8. [Custom Hooks](#custom-hooks)
9. [API Layer (`lib/api.js`)](#api-layer-libapiJS)
10. [Real-time Layer (`lib/socket.js`)](#real-time-layer-libsocketjs)
11. [Routing](#routing)
12. [Styling](#styling)
13. [NPM Scripts](#npm-scripts)

---

## ⚙️ Tech Stack

| Category          | Technology                          | Version  |
|-------------------|-------------------------------------|----------|
| Framework         | React                               | ^19.2    |
| Build tool        | Vite                                | ^8.0     |
| Styling           | Tailwind CSS                        | ^4.3     |
| Routing           | React Router DOM                    | ^7.17    |
| HTTP client       | Axios                               | ^1.17    |
| Real-time         | socket.io-client                    | ^4.8     |
| Drag-and-drop     | @dnd-kit/core + @dnd-kit/sortable   | ^6 / ^10 |
| Animations        | Framer Motion                       | ^12.40   |
| Icons             | Lucide React                        | ^1.18    |
| Notifications     | react-hot-toast                     | ^2.6     |
| Date utilities    | date-fns                            | ^4.4     |

---

## 📁 Project Structure

```
frontend/
├── index.html               # HTML shell — mounts #root
├── vite.config.js           # Vite config (React + Tailwind v4 plugin)
├── eslint.config.js         # ESLint rules (react-hooks, react-refresh)
├── package.json
├── .env.example             # Template for environment variables
└── src/
    ├── main.jsx             # React 19 entry — createRoot + providers
    ├── App.jsx              # Root layout, router, global providers
    ├── index.css            # Tailwind directives + global custom styles
    │
    ├── pages/
    │   ├── Landing.jsx      # Public marketing/landing page
    │   ├── Login.jsx        # Login form
    │   ├── Register.jsx     # Registration form
    │   ├── Dashboard.jsx    # Main dashboard — board list + stats + charts
    │   ├── BoardPage.jsx    # Full Kanban board view (columns + tasks)
    │   ├── MyTasks.jsx      # Personal task list across all boards
    │   ├── Calendar.jsx     # Calendar view of tasks by due date
    │   ├── Team.jsx         # Team members overview
    │   ├── Settings.jsx     # User profile/settings page
    │   └── NotFound.jsx     # 404 page
    │
    ├── components/
    │   ├── ActivityFeed.jsx       # Real-time activity log component
    │   ├── CommandMenu.jsx        # Keyboard command palette (Cmd/Ctrl+K)
    │   │
    │   ├── ai/
    │   │   ├── AIGenerateModal.jsx  # Modal: generate tasks from a project goal
    │   │   └── AISummaryModal.jsx   # Modal: display Gemini board summary
    │   │
    │   ├── auth/
    │   │   └── (auth form components)
    │   │
    │   ├── board/
    │   │   ├── KanbanBoard.jsx      # DnD context + column renderer
    │   │   ├── Column.jsx           # Droppable column with task list
    │   │   ├── TaskCard.jsx         # Draggable task card
    │   │   ├── TaskModal.jsx        # Task detail/edit modal
    │   │   ├── CreateBoardModal.jsx # Create new board modal
    │   │   └── MembersModal.jsx     # Add/remove board members modal
    │   │
    │   ├── landing/
    │   │   └── (landing page sections)
    │   │
    │   ├── layout/
    │   │   ├── AppLayout.jsx        # Main app shell (Sidebar + Topbar + outlet)
    │   │   ├── Sidebar.jsx          # Collapsible navigation sidebar
    │   │   └── Topbar.jsx           # Top navigation bar
    │   │
    │   └── ui/
    │       ├── Avatar.jsx           # User avatar (initials or image)
    │       ├── Badge.jsx            # Priority / status badge
    │       ├── Button.jsx           # Styled button component
    │       ├── ConfirmDialog.jsx    # Delete confirmation dialog
    │       ├── Input.jsx            # Styled input/textarea component
    │       ├── Modal.jsx            # Generic accessible modal wrapper
    │       ├── PromptDialog.jsx     # Text-input dialog
    │       ├── Skeleton.jsx         # Loading skeleton placeholder
    │       └── Spinner.jsx          # Animated loading spinner
    │
    ├── context/
    │   ├── AuthContext.jsx    # Authentication state (user, token, login, logout)
    │   └── BoardsContext.jsx  # Global boards list (shared across pages)
    │
    ├── hooks/
    │   ├── useBoard.js        # Full board state — columns, tasks, drag-and-drop, Socket.IO
    │   └── useWorkspace.js    # Workspace-level data (boards list, create board)
    │
    ├── lib/
    │   ├── api.js             # Axios HTTP client + all API call functions
    │   ├── socket.js          # Socket.IO client setup (lazy init, token auth)
    │   ├── mockData.js        # Local mock data (used during frontend-only development)
    │   └── utils.js           # Shared utility functions (formatDate, truncate, etc.)
    │
    └── routes/
        └── ProtectedRoute.jsx # HOC: redirects unauthenticated users to /login
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18
- The **backend server** must be running at `http://localhost:5050` (or set via `.env`)

### Installation

```bash
# 1. Install dependencies
cd frontend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env if the backend runs on a different host/port

# 3. Start the development server
npm run dev
```

The app will be available at **http://localhost:5173** with HMR (Hot Module Replacement) enabled.

---

## 🔑 Environment Variables

Copy `.env.example` → `.env`:

| Variable         | Description                              | Default                      |
|------------------|------------------------------------------|------------------------------|
| `VITE_API_URL`   | Backend REST API base URL                | `http://localhost:5050/api`  |
| `VITE_SOCKET_URL`| Backend Socket.IO server URL             | `http://localhost:5050`      |

> All Vite environment variables must be prefixed with `VITE_` to be accessible in client-side code.

---

## 📄 Pages

### `Landing.jsx`
Public landing page displayed to unauthenticated users. Contains feature highlights and calls to action for registration/login.

### `Login.jsx`
Login form with email + password fields. On success, stores the JWT in `localStorage` via `setToken()` and redirects to `/dashboard`.

### `Register.jsx`
Registration form with name, email, and password fields. Performs basic client-side validation before calling the backend.

### `Dashboard.jsx`
The main workspace view after login. Displays:
- Summary statistics (total boards, tasks, completed tasks, in-progress tasks)
- Board cards with task counts, member avatars, and quick navigation
- Recent activity feed
- Charts and visual analytics

### `BoardPage.jsx`
Full Kanban board view. Integrates:
- **`useBoard`** hook for all board state and real-time updates
- **`KanbanBoard`** component for drag-and-drop column/task management
- **AI Generate** and **AI Summary** modals
- **Members** management modal
- Real-time presence indicators (who else is viewing the board)

### `MyTasks.jsx`
Cross-board task list showing all tasks assigned to the currently authenticated user. Supports filtering by priority and sorting.

### `Calendar.jsx`
Calendar view mapping tasks to their `due_date`. Provides a monthly grid with clickable date cells to view task details.

### `Team.jsx`
Overview of all users across all boards the current user belongs to.

### `Settings.jsx`
User profile management: update display name, avatar URL, and password.

### `NotFound.jsx`
404 fallback page for unmatched routes.

---

## 🧩 Components

### Layout Components

#### `AppLayout.jsx`
The main authenticated app shell. Renders the persistent `Sidebar` and `Topbar`, with a React Router `<Outlet />` for the current page. Handles sidebar collapse/expand state.

#### `Sidebar.jsx`
Collapsible left-side navigation. Includes:
- Application logo / brand
- Navigation links (Dashboard, My Tasks, Calendar, Team, Settings)
- Board list (quick access to recent boards)
- User profile snippet at the bottom

#### `Topbar.jsx`
Top navigation bar. Includes:
- Current page title / breadcrumb
- Global search trigger (opens `CommandMenu`)
- Notification bell
- User avatar and account menu

---

### Board Components

#### `KanbanBoard.jsx`
The root drag-and-drop context (`DndContext` from `@dnd-kit/core`). Manages:
- Column ordering via horizontal drag
- Task ordering within a column (vertical drag)
- Task movement between columns (cross-column drag)
- Drag overlay (the "ghost" card shown while dragging)

#### `Column.jsx`
A droppable `SortableContext` column. Renders:
- Column header with title and task count
- Edit / delete column controls
- List of `TaskCard` components
- "Add task" inline form

#### `TaskCard.jsx`
A draggable task card using `useSortable`. Displays:
- Task title
- Priority badge (color-coded)
- Due date (relative or absolute)
- Assignee avatar
- Click handler to open `TaskModal`

#### `TaskModal.jsx`
Full task detail/edit modal. Allows editing:
- Title, description
- Priority (low / medium / high / urgent)
- Due date
- Assignee (searchable user dropdown)
- Delete task action

#### `CreateBoardModal.jsx`
Form modal for creating a new board. Fields: title, description, color picker.

#### `MembersModal.jsx`
Modal for managing board members. Features:
- List current members with their role
- Add member by email address
- Remove member (owner/admin only)

---

### AI Components

#### `AIGenerateModal.jsx`
AI task generation modal. User enters a project goal and task count. Options:
- **Preview mode** — see generated tasks without saving
- **Persist mode** — select a target column and save tasks directly to the board

#### `AISummaryModal.jsx`
Displays the AI-generated sprint summary from the backend. Shows:
- Headline overview sentence
- Lists for completed, in-progress, risks, and recommendations

---

### UI Primitives

| Component         | Description                                                            |
|-------------------|------------------------------------------------------------------------|
| `Avatar`          | Displays user avatar image or initials fallback with configurable size |
| `Badge`           | Color-coded label for priorities (`low`, `medium`, `high`, `urgent`)   |
| `Button`          | Styled button with variants: `primary`, `secondary`, `ghost`, `danger` |
| `ConfirmDialog`   | Modal asking "Are you sure?" before destructive actions                |
| `Input`           | Styled input and textarea with label, error message, and icon support  |
| `Modal`           | Generic accessible modal wrapper with backdrop and keyboard close       |
| `PromptDialog`    | Modal with a text input field for renaming/quick-input actions         |
| `Skeleton`        | Animated loading placeholder for cards and content blocks              |
| `Spinner`         | Small inline animated spinner for async loading states                 |

---

### `ActivityFeed.jsx`
Real-time activity log panel. Subscribes to `activity:new` Socket.IO events and renders a chronological list of board activities with user avatars and timestamps.

### `CommandMenu.jsx`
Keyboard-accessible command palette triggered by `Cmd+K` / `Ctrl+K`. Allows quick navigation between boards and pages.

---

## 🧠 State Management & Context

### `AuthContext` (`src/context/AuthContext.jsx`)

Provides authentication state application-wide.

```jsx
const { user, login, logout, isLoading } = useContext(AuthContext);
```

| Value       | Type       | Description                                            |
|-------------|------------|--------------------------------------------------------|
| `user`      | Object     | Authenticated user (`id`, `name`, `email`, `avatar_url`) or `null` |
| `login`     | Function   | Accepts `{ user, token }`, stores token, sets user state |
| `logout`    | Function   | Clears token from `localStorage`, resets user to `null` |
| `isLoading` | Boolean    | `true` while the initial `/auth/me` check is pending  |

The context performs a **session restore** on mount by calling `/auth/me` with any stored JWT.

### `BoardsContext` (`src/context/BoardsContext.jsx`)

Shares the boards list across pages without prop-drilling.

```jsx
const { boards, setBoards, refreshBoards } = useContext(BoardsContext);
```

---

## 🪝 Custom Hooks

### `useBoard(boardId)` (`src/hooks/useBoard.js`)

The primary hook for `BoardPage`. Manages all board state and side-effects.

**Returns:**

| Value              | Type      | Description                                              |
|--------------------|-----------|----------------------------------------------------------|
| `board`            | Object    | Board metadata                                           |
| `columns`          | Array     | Ordered list of columns                                  |
| `tasks`            | Array     | All tasks on the board                                   |
| `members`          | Array     | Board members                                            |
| `role`             | string    | The current user's role (`owner`, `admin`, `member`)     |
| `isLoading`        | boolean   | `true` while the initial board data is being fetched     |
| `activeViewers`    | Array     | Users currently viewing the board (via Socket.IO presence)|
| `createTask`       | Function  | `(columnId, data) => Promise<task>`                      |
| `updateTask`       | Function  | `(taskId, data) => Promise<task>`                        |
| `moveTask`         | Function  | `(taskId, columnId, position) => Promise<void>`          |
| `deleteTask`       | Function  | `(taskId) => Promise<void>`                              |
| `createColumn`     | Function  | `(title) => Promise<column>`                             |
| `updateColumn`     | Function  | `(columnId, data) => Promise<column>`                    |
| `deleteColumn`     | Function  | `(columnId) => Promise<void>`                            |
| `handleDragEnd`    | Function  | DnD kit `onDragEnd` handler — moves tasks/columns        |

**Socket.IO integration:**

The hook connects to the board room on mount, listens for all `task:*`, `column:*`, `board:*`, `activity:new`, and `presence:*` events, and applies live updates to local state without re-fetching.

### `useWorkspace()` (`src/hooks/useWorkspace.js`)

Fetches and manages the list of boards for the current user.

**Returns:** `{ boards, isLoading, createBoard, deleteBoard, refreshBoards }`

---

## 🌐 API Layer (`lib/api.js`)

Exports a configured **Axios instance** and typed API call groups.

### Axios Instance

```js
import api from "./lib/api";
// baseURL: VITE_API_URL || "http://localhost:5050/api"
// Automatically attaches Bearer token from localStorage on every request.
// 401 responses clear the token and redirect to /login.
```

### API Groups

| Export     | Methods                                                               |
|------------|-----------------------------------------------------------------------|
| `authApi`  | `register(data)`, `login(data)`, `me()`                              |
| `userApi`  | `search(q)`                                                           |
| `boardApi` | `list()`, `create(data)`, `get(id)`, `update(id, data)`, `remove(id)`, `activity(id)`, `addMember(id, data)`, `removeMember(id, userId)` |
| `columnApi`| `create(boardId, data)`, `update(boardId, colId, data)`, `remove(boardId, colId)` |
| `taskApi`  | `list(boardId, params)`, `create(boardId, data)`, `update(boardId, taskId, data)`, `move(boardId, taskId, data)`, `remove(boardId, taskId)` |
| `aiApi`    | `generateTasks(boardId, data)`, `breakdown(boardId, data)`, `summary(boardId)` |

### Token Helpers

```js
import { getToken, setToken, clearToken } from "./lib/api";
```

---

## ⚡ Real-time Layer (`lib/socket.js`)

Provides a **lazily-initialised singleton** Socket.IO client.

```js
import { getSocket, connectSocket, disconnectSocket } from "./lib/socket";

// Connect (e.g., after login)
connectSocket();

// Get the shared socket instance
const socket = getSocket();
socket.emit("board:join", boardId);
socket.on("task:created", (task) => { ... });

// Disconnect (e.g., on logout)
disconnectSocket();
```

| Export              | Description                                                         |
|---------------------|---------------------------------------------------------------------|
| `getSocket()`       | Returns the singleton socket, creating it lazily if needed          |
| `connectSocket()`   | Connects the socket (refreshes auth token before connecting)        |
| `disconnectSocket()`| Disconnects and cleans up the socket                                |

The socket is configured with:
- `autoConnect: false` — connects only when explicitly called
- `transports: ["websocket"]` — skips long-polling for efficiency
- `auth: { token: getToken() }` — JWT sent with the handshake

---

## 🛡️ Routing

```
/                 → Landing.jsx            (public)
/login            → Login.jsx              (public)
/register         → Register.jsx           (public)
/dashboard        → Dashboard.jsx          (protected)
/boards/:id       → BoardPage.jsx          (protected)
/my-tasks         → MyTasks.jsx            (protected)
/calendar         → Calendar.jsx           (protected)
/team             → Team.jsx               (protected)
/settings         → Settings.jsx           (protected)
*                 → NotFound.jsx           (catch-all)
```

### `ProtectedRoute.jsx`

Wraps protected pages. Reads authentication state from `AuthContext`. Redirects to `/login` if `user` is `null` after the initial loading phase completes.

---

## 🎨 Styling

- **Tailwind CSS v4** via the `@tailwindcss/vite` plugin (zero `tailwind.config.js` needed)
- Global base styles and CSS custom properties are defined in `src/index.css`
- Dark mode is the primary design language — colors use rich slate/indigo/violet palettes
- **Framer Motion** provides page transitions and component enter/exit animations
- Components use Tailwind utility classes directly — no separate CSS modules

### Design Tokens (CSS Variables in `index.css`)

Custom properties establish the design system:
- Color palette: `--color-*` (primary, surface, text, border, etc.)
- Spacing and radius: `--radius-*`
- Typography: Google Fonts (Inter)

---

## 📦 NPM Scripts

| Script    | Command          | Description                                             |
|-----------|------------------|---------------------------------------------------------|
| `dev`     | `npm run dev`    | Start Vite dev server at `http://localhost:5173`        |
| `build`   | `npm run build`  | Build production bundle to `dist/`                      |
| `preview` | `npm run preview`| Preview the production build locally                    |
| `lint`    | `npm run lint`   | Run ESLint checks across the project                    |

---

## 🔧 Development Notes

### Mock API Mode

The `lib/api.js` file ships with a **commented-out mock API block** (`MOCK API` section). During early frontend development (before the backend is ready), you can:

1. Uncomment the `MOCK API` block
2. Comment out the `REAL API` block
3. Uncomment `import * as mock from "./mockData"`

All components remain unchanged — they only import from `lib/api.js`.

### Mock Socket Mode

Similarly, `lib/socket.js` contains a **commented-out no-op socket** (`MOCK SOCKET` section) that returns a chainable stub so all `socket.on()` / `socket.emit()` calls work without throwing errors.

### Adding a New Page

1. Create the page component in `src/pages/`
2. Add a route in `App.jsx` (wrap with `<ProtectedRoute>` if auth required)
3. Add a nav link in `Sidebar.jsx`
