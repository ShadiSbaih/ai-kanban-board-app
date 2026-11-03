import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { io, type Socket } from "socket.io-client";
import { randomUUID } from "node:crypto";
import {
  authResponseSchema,
  boardSchema,
  boardDetailSchema,
  taskSchema,
  type User,
  type TaskSuggestion,
  type ServerToClientEvents,
  type ClientToServerEvents,
} from "@kanban/contracts";
import { AppModule } from "../src/app.module.js";
import { configureTestApp } from "./create-test-app.js";
import { DatabaseService } from "../src/database/database.service.js";
import { BoardsGateway } from "../src/boards/boards.gateway.js";
import { BoardAccessService } from "../src/boards/board-access.service.js";
import { ActivityService } from "../src/boards/activity/activity.service.js";
import { GeminiService } from "../src/ai/gemini.service.js";
type Session = { user: User; token: string };
const suggestions: TaskSuggestion[] = [
  {
    title: "Reviewed task",
    description: "The exact preview",
    priority: "high",
  },
  { title: "Second task", description: "In review order", priority: "low" },
];
describe("PostgreSQL board workflows", () => {
  let app: INestApplication, db: DatabaseService, origin: string;
  let owner: Session,
    member: Session,
    outsider: Session,
    boardId: string,
    otherBoardId: string,
    columnId: string,
    doneId: string,
    otherColumnId: string,
    taskId: string;
  const users: string[] = [];
  const sockets: Socket<ServerToClientEvents, ClientToServerEvents>[] = [];
  const generate = jest
    .fn<() => Promise<TaskSuggestion[]>>()
    .mockResolvedValue(suggestions);
  const api = () => request(app.getHttpServer());
  const header = (session: Session) => ({
    Authorization: `Bearer ${session.token}`,
  });
  async function register(name: string) {
    const response = await api()
      .post("/api/auth/register")
      .send({
        name,
        email: `${randomUUID()}@test.local`,
        password: "test-password",
      })
      .expect(201);
    const session = authResponseSchema.parse(response.body);
    users.push(session.user.id);
    return session;
  }
  async function socketFor(session: Session) {
    const socket = io(origin, {
      auth: { token: session.token },
      transports: ["websocket"],
      autoConnect: false,
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("connect_error", reject);
      socket.connect();
    });
    return socket;
  }
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GeminiService)
      .useValue({
        generateTasks: generate,
        breakdown: generate,
        summary: async () => ({
          headline: "Summary",
          completed: [],
          inProgress: [],
          risks: [],
          recommendations: [],
        }),
      })
      .compile();
    app = configureTestApp(module.createNestApplication({ logger: false }));
    await app.listen(0, "127.0.0.1");
    origin = await app.getUrl();
    db = app.get(DatabaseService);
    owner = await register("Owner");
    member = await register("Member");
    outsider = await register("Outsider");
    boardId = boardSchema.parse(
      (
        await api()
          .post("/api/boards")
          .set(header(owner))
          .send({ title: "Integration board" })
          .expect(201)
      ).body.board,
    ).id;
    otherBoardId = boardSchema.parse(
      (
        await api()
          .post("/api/boards")
          .set(header(outsider))
          .send({ title: "Other board" })
          .expect(201)
      ).body.board,
    ).id;
    const detail = boardDetailSchema.parse(
      (await api().get(`/api/boards/${boardId}`).set(header(owner)).expect(200))
        .body,
    );
    columnId = detail.columns[0].id;
    doneId = detail.columns[3].id;
    otherColumnId = boardDetailSchema.parse(
      (
        await api()
          .get(`/api/boards/${otherBoardId}`)
          .set(header(outsider))
          .expect(200)
      ).body,
    ).columns[0].id;
  });
  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    if (db) await db.user.deleteMany({ where: { id: { in: users } } });
    await app?.close();
  });
  it("logs in, sanitizes users and creates default columns and owner membership", async () => {
    const login = await api()
      .post("/api/auth/login")
      .send({ email: owner.user.email, password: "test-password" })
      .expect(200);
    expect(authResponseSchema.parse(login.body).user.id).toBe(owner.user.id);
    expect(login.body.user).not.toHaveProperty("password_hash");
    await api()
      .post("/api/auth/login")
      .send({ email: owner.user.email, password: "wrong" })
      .expect(401);
    const detail = boardDetailSchema.parse(
      (await api().get(`/api/boards/${boardId}`).set(header(owner)).expect(200))
        .body,
    );
    expect(detail.columns.map((c) => c.title)).toEqual([
      "Todo",
      "In Progress",
      "Review",
      "Done",
    ]);
    expect(detail.role).toBe("owner");
  });
  it("enforces membership and ownership", async () => {
    await api().get(`/api/boards/${boardId}`).set(header(outsider)).expect(403);
    await api()
      .post(`/api/boards/${boardId}/members`)
      .set(header(owner))
      .send({ email: member.user.email })
      .expect(201);
    await api()
      .delete(`/api/boards/${boardId}`)
      .set(header(member))
      .expect(403);
    await api()
      .post(`/api/boards/${boardId}/members`)
      .set(header(member))
      .send({ email: outsider.user.email })
      .expect(403);
    await api()
      .post(`/api/boards/${boardId}/members`)
      .set(header(owner))
      .send({ email: owner.user.email })
      .expect(400);
  });
  it("creates tasks and preserves omitted fields while allowing explicit clearing", async () => {
    const task = taskSchema.parse(
      (
        await api()
          .post(`/api/boards/${boardId}/tasks`)
          .set(header(owner))
          .send({
            column_id: columnId,
            title: "Original task",
            description: "Details",
            priority: "urgent",
            assignee_id: member.user.id,
            due_date: "2026-11-10T00:00:00.000Z",
          })
          .expect(201)
      ).body.task,
    );
    taskId = task.id;
    const updated = taskSchema.parse(
      (
        await api()
          .patch(`/api/boards/${boardId}/tasks/${taskId}`)
          .set(header(member))
          .send({ title: "Renamed task" })
          .expect(200)
      ).body.task,
    );
    expect(updated.assignee_id).toBe(member.user.id);
    expect(updated.description).toBe("Details");
    expect(updated.due_date).toBe(task.due_date);
    const cleared = taskSchema.parse(
      (
        await api()
          .patch(`/api/boards/${boardId}/tasks/${taskId}`)
          .set(header(owner))
          .send({ description: null, assignee_id: null, due_date: null })
          .expect(200)
      ).body.task,
    );
    expect(cleared.description).toBeNull();
    expect(cleared.assignee_id).toBeNull();
    expect(cleared.due_date).toBeNull();
  });
  it("rejects cross-board references and unauthorized assignees", async () => {
    await api()
      .post(`/api/boards/${boardId}/tasks`)
      .set(header(owner))
      .send({ column_id: otherColumnId, title: "Wrong column" })
      .expect(400);
    await api()
      .patch(`/api/boards/${boardId}/tasks/${taskId}`)
      .set(header(owner))
      .send({ assignee_id: outsider.user.id })
      .expect(400);
    await api()
      .patch(`/api/boards/${otherBoardId}/tasks/${taskId}`)
      .set(header(outsider))
      .send({ title: "Wrong board" })
      .expect(404);
  });
  it("moves tasks with fractional ordering that survives a new read", async () => {
    await api()
      .patch(`/api/boards/${boardId}/tasks/${taskId}/move`)
      .set(header(member))
      .send({ column_id: doneId, position: 512.5 })
      .expect(200);
    const detail = boardDetailSchema.parse(
      (await api().get(`/api/boards/${boardId}`).set(header(owner)).expect(200))
        .body,
    );
    expect(detail.tasks.find((t) => t.id === taskId)).toMatchObject({
      column_id: doneId,
      position: 512.5,
    });
  });
  it("rolls back task writes when activity persistence fails", async () => {
    const before = await db.task.count({ where: { board_id: boardId } });
    const record = jest
      .spyOn(app.get(ActivityService), "record")
      .mockRejectedValueOnce(new Error("simulated activity failure"));
    await api()
      .post(`/api/boards/${boardId}/tasks`)
      .set(header(owner))
      .send({ column_id: columnId, title: "Must roll back" })
      .expect(500);
    record.mockRestore();
    expect(await db.task.count({ where: { board_id: boardId } })).toBe(before);
  });
  it("previews without writes and saves the exact batch without another generation", async () => {
    const before = await db.task.count({ where: { board_id: boardId } });
    const preview = await api()
      .post(`/api/boards/${boardId}/ai/generate-tasks`)
      .set(header(owner))
      .send({ goal: "A project", count: 2 })
      .expect(200);
    expect(preview.body.persisted).toBe(false);
    expect(await db.task.count({ where: { board_id: boardId } })).toBe(before);
    const calls = generate.mock.calls.length;
    const persisted = await api()
      .post(`/api/boards/${boardId}/ai/persist-tasks`)
      .set(header(owner))
      .send({ column_id: columnId, tasks: preview.body.tasks })
      .expect(201);
    expect(persisted.body.tasks.map((t: { title: string }) => t.title)).toEqual(
      suggestions.map((t) => t.title),
    );
    expect(generate).toHaveBeenCalledTimes(calls);
    await api()
      .post(`/api/boards/${boardId}/ai/persist-tasks`)
      .set(header(owner))
      .send({ column_id: otherColumnId, tasks: suggestions })
      .expect(400);
    const rollbackCount = await db.task.count({ where: { board_id: boardId } });
    const record = jest
      .spyOn(app.get(ActivityService), "record")
      .mockRejectedValueOnce(new Error("batch activity failure"));
    await api()
      .post(`/api/boards/${boardId}/ai/persist-tasks`)
      .set(header(owner))
      .send({ column_id: columnId, tasks: suggestions })
      .expect(500);
    record.mockRestore();
    expect(await db.task.count({ where: { board_id: boardId } })).toBe(
      rollbackCount,
    );
  });
  it("authorizes socket joins, broadcasts committed changes and evicts removed members", async () => {
    const viewer = await socketFor(member);
    const stranger = await socketFor(outsider);
    const denied = await stranger.emitWithAck("board:join", boardId);
    expect(denied.ok).toBe(false);
    expect((await viewer.emitWithAck("board:join", boardId)).ok).toBe(true);
    const received = new Promise<unknown>((resolve) =>
      viewer.once("task:updated", resolve),
    );
    await api()
      .patch(`/api/boards/${boardId}/tasks/${taskId}`)
      .set(header(owner))
      .send({ title: "Live task" })
      .expect(200);
    expect(await received).toMatchObject({ id: taskId, title: "Live task" });
    const revoked = new Promise<unknown>((resolve) =>
      viewer.once("board:access-revoked", resolve),
    );
    await api()
      .delete(`/api/boards/${boardId}/members/${member.user.id}`)
      .set(header(owner))
      .expect(200);
    expect(await revoked).toEqual({ id: boardId });
    expect((await viewer.emitWithAck("board:join", boardId)).ok).toBe(false);
    await api().get(`/api/boards/${boardId}`).set(header(member)).expect(403);
  });
  it("cancels a room join when the client leaves during authorization", async () => {
    const viewer = await socketFor(owner);
    const access = app.get(BoardAccessService);
    const original = access.require.bind(access);
    let release!: () => void;
    let started!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const checking = new Promise<void>((resolve) => {
      started = resolve;
    });
    const check = jest
      .spyOn(access, "require")
      .mockImplementationOnce(async (id, userId) => {
        started();
        await gate;
        return original(id, userId);
      });
    const joining = viewer.emitWithAck("board:join", boardId);
    await checking;
    viewer.emit("board:leave", boardId);
    await viewer.emitWithAck("board:join", otherBoardId);
    release();
    expect((await joining).ok).toBe(false);
    check.mockRestore();
    const viewers = await app
      .get(BoardsGateway)
      .server.in(`board:${boardId}`)
      .fetchSockets();
    expect(viewers.some((s) => s.id === viewer.id)).toBe(false);
  });
  it("deletes column tasks and then deletes the board", async () => {
    await api()
      .delete(`/api/boards/${boardId}/columns/${doneId}`)
      .set(header(owner))
      .expect(200);
    expect(await db.task.findUnique({ where: { id: taskId } })).toBeNull();
    await api().delete(`/api/boards/${boardId}`).set(header(owner)).expect(200);
    expect(await db.board.findUnique({ where: { id: boardId } })).toBeNull();
    expect(await db.task.count({ where: { board_id: boardId } })).toBe(0);
  });
});
