# AI Kanban Board

A React TypeScript client and a NestJS TypeScript API, organized as a small npm workspace. PostgreSQL stores application data; Prisma owns the schema and migrations; Socket.IO delivers board updates; Gemini provides task generation, breakdown, and summaries.

## Structure

```text
apps/web/             React, Vite, Tailwind, TanStack Query
apps/api/             NestJS, Prisma, PostgreSQL, Socket.IO, Gemini
packages/contracts/   Framework-independent Zod schemas and inferred types
```

The web app groups code by auth, boards, workspace views, landing, and settings. The app folder composes routes, providers, and layout; shared contains reusable UI and transport utilities. API feature modules own their controllers and services. The boards module owns columns, tasks, membership, activity, access checks, and its gateway. Services use the single injected Prisma client directly.

The API source follows this layout:

```text
apps/api/src/
  main.ts                 Nest bootstrap: prefix, CORS, sockets, shutdown
  app.module.ts           Application modules and global error filter
  auth/                   Authentication controller, service, guard, decorator
  users/                  User search controller and service
  boards/                 Board controller/service, access checks, gateway
    tasks/                Task controller and service
    columns/              Column controller and service
    members/              Membership controller and service
    activity/             Activity controller and service
  ai/                     AI controller and Gemini service
  database/               Prisma module and client lifecycle
  config/                 Zod environment schema and inferred configuration type
  common/                 Validation pipe, error filter, response serialization
  health/                 Root and health endpoints
```

Module files contain dependency wiring. Controllers validate requests and delegate to focused services. `ConfigModule` validates the environment at startup; bootstrap and services read it through typed `ConfigService` injection. The Socket.IO adapter applies that same validated client origin. Express remains Nest's default HTTP adapter; application routes use Nest controllers, guards, and pipes. The global filter preserves the public error envelope through Nest's HTTP adapter API. Test application setup lives under `apps/api/test/`.

Public request and response types come from contracts, which has no React, Nest, or Prisma dependency. Server-side validation is authoritative. Socket events invalidate the same query cache used by board and workspace views. Only task movement is optimistic, using a temporary overlay while canonical data is reconciled.

## Requirements

- Node.js 22.12 or newer supported LTS release; npm 10 or newer.
- PostgreSQL 15 or newer, with permission to create tables and the pgcrypto extension.
- A Gemini API key and an available model for AI features. Other features work without AI configuration.

TypeScript is pinned to 6.0.3 for current lint/test-tool compatibility. Prisma CLI, client, and adapter are pinned together at 7.10.1. Dependencies are recorded in the root lockfile.

## Local setup

1. Run `npm ci` at the repository root.
2. Copy `apps/api/.env.example` to `apps/api/.env`. Set `DATABASE_URL` to a **new development database**, and set a random `JWT_SECRET` of at least 32 characters. Use the connection URL's SSL settings for your PostgreSQL provider; local PostgreSQL does not require SSL.
3. Copy `apps/web/.env.example` to `apps/web/.env` if overriding the default local API/socket URLs.
4. Run `npm run db:generate`, `npm run db:migrate`, and optionally `npm run db:seed`.
5. Run `npm run dev`.

The web app runs at http://localhost:5173; the API runs at http://localhost:5050. Root `dev` builds shared contracts and generates the database client before starting watchers. Production builds use `npm run build`; run the built API with `npm run start -w @kanban/api`.

The seed is idempotent: it creates `demo@kanban.local` and a welcome board without deleting existing records. Its development password is `kanban-demo-2026`, or the value of `DEMO_PASSWORD` on first creation. Set Gemini configuration on the API only; never expose the API key through a Vite variable.

## Commands

| Command                    | Purpose                                          |
| -------------------------- | ------------------------------------------------ |
| `npm run dev`              | Watch contracts, API, and web app together       |
| `npm run build`            | Generate Prisma, build contracts and both apps   |
| `npm run typecheck`        | Check source, tests, and database tooling        |
| `npm run lint`             | Lint the workspace                               |
| `npm test`                 | Run API boundary and frontend regression tests   |
| `npm run check`            | Lint, typecheck, unit/component tests, and build |
| `npm run test:integration` | Real PostgreSQL API and socket tests             |
| `npm run test:e2e`         | Build and run browser acceptance tests           |
| `npm run db:generate`      | Generate the Prisma client                       |
| `npm run db:migrate`       | Apply committed migrations                       |
| `npm run db:seed`          | Add idempotent development fixtures              |
| `npm run format`           | Format source and configuration                  |

For schema changes, edit the Prisma schema and run `npm exec -w @kanban/api -- prisma migrate dev --name describe_change` against a development database. Commit the resulting migration. Avoid schema pushes and resets as a deployment workflow.

## Database and browser tests

Create a separate PostgreSQL database and set `TEST_DATABASE_URL`. Apply migrations to that database before testing. Never point tests at development or production data. Integration tests create uniquely identified users/boards and clean up only their own fixtures; they never truncate tables.

PowerShell example:

```powershell
$env:TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/kanban_test'
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:migrate
Remove-Item Env:DATABASE_URL
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

The integration suite mocks Gemini while exercising the real Nest HTTP server, PostgreSQL transactions, and Socket.IO authorization/delivery. Browser tests start their own API on port 5057 and web app on 5177, use the test database, and exercise registration, login/logout, board/task creation, dragging, persistence after refresh, exact AI preview saving, and workspace screens. The browser's generation request is mocked; saving still uses the real API. Browser test accounts remain in the dedicated test database; generated boards are removed after a successful workflow.

## Public behavior

Existing routes, snake_case payloads, bearer JWT authentication, the `kanban_token` storage key, and socket event names are preserved. HTTP errors use `{ error: string }`. Board snapshots return `{ board, columns, tasks, members, role }`.

- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`.
- User search: `/api/users/search?q=`.
- Boards: `/api/boards`, board details/updates/deletion, members and activity.
- Columns/tasks: board-scoped creation, editing, deletion; task movement uses `column_id` and finite numeric `position`.
- AI: `generate-tasks`, `breakdown`, `summary`, and `persist-tasks` beneath `/api/boards/:boardId/ai`.

`generate-tasks` previews without writing unless `column_id` is supplied. The UI saves a reviewed preview using `POST .../ai/persist-tasks` with `{ column_id, tasks }`, which never calls Gemini. Saving a batch and its activity record is atomic.

PATCH semantics distinguish omission from explicit null: omitted fields are retained; nullable description, due date, and assignee fields can be cleared. Cross-board references are rejected. Members may edit board content and use AI; owners/admins manage membership; only the owner deletes a board. The owner role cannot be overwritten by an invitation. Removing membership unassigns affected tasks and evicts that user's board sockets.

The original API root remains available at `/`; `/api/health` reports application startup status. The API validates core configuration and connects to PostgreSQL at startup. AI configuration failures affect AI requests only.
