import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import type { JoinAck, BoardDetail, Task } from "@kanban/contracts";
import { boardId, columnId, doneId, detail, task } from "../../test/fixtures";
import { useBoard } from "./useBoard";
import { boardKeys } from "./queries";
import { ApiError } from "../../shared/lib/http";
const fake = vi.hoisted(() => {
  const handlers = new Map<string, Set<(data?: unknown) => void>>();
  const socket = {
    connected: true,
    on: vi.fn((event: string, handler: (data?: unknown) => void) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
    }),
    off: vi.fn((event: string, handler: (data?: unknown) => void) => {
      handlers.get(event)?.delete(handler);
    }),
    emit: vi.fn(
      (event: string, _id: string, ack?: (result: JoinAck) => void) => {
        if (event === "board:join") ack?.({ ok: true });
      },
    ),
  };
  return {
    socket,
    handlers,
    get: vi.fn<() => Promise<BoardDetail>>(),
    move: vi.fn<() => Promise<Task>>(),
  };
});
vi.mock("../../shared/lib/socket", () => ({
  connectSocket: () => fake.socket,
}));
vi.mock("./api", () => ({
  boardApi: { get: fake.get, list: async () => [], activity: async () => [] },
  taskApi: { move: fake.move },
  columnApi: {},
}));
const publish = (event: string, data?: unknown) =>
  fake.handlers.get(event)?.forEach((handler) => handler(data));
let cache: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <QueryClientProvider client={cache}>{children}</QueryClientProvider>
    </MemoryRouter>
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  fake.handlers.clear();
  fake.get.mockResolvedValue(detail);
  fake.move.mockResolvedValue(task);
  cache = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
});
afterEach(() => {
  cleanup();
  cache.clear();
});
describe("board cache and room ownership", () => {
  it("uses socket echoes to refetch rather than append duplicate entities", async () => {
    const { result } = renderHook(() => useBoard(boardId), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => {
      publish("task:created", task);
      publish("column:created", detail.columns[0]);
    });
    await waitFor(() => expect(fake.get.mock.calls.length).toBeGreaterThan(1));
    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.columns).toHaveLength(2);
  });
  it("rejoins and refetches on reconnect and removes all subscriptions on unmount", async () => {
    const { result, unmount } = renderHook(() => useBoard(boardId), {
      wrapper,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const joins = fake.socket.emit.mock.calls.length;
    act(() => publish("connect"));
    await waitFor(() =>
      expect(fake.socket.emit.mock.calls.length).toBeGreaterThan(joins),
    );
    unmount();
    expect(fake.socket.emit).toHaveBeenCalledWith("board:leave", boardId);
    expect([...fake.handlers.values()].every((h) => h.size === 0)).toBe(true);
  });
  it("keeps a failed optimistic move from overwriting another user change", async () => {
    let rejectMove!: (error: Error) => void;
    fake.move.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectMove = reject;
      }),
    );
    const { result } = renderHook(() => useBoard(boardId), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    let move!: Promise<void>;
    act(() => {
      move = result.current.moveTask(task.id, doneId, 500);
    });
    await waitFor(() => expect(result.current.tasks[0].column_id).toBe(doneId));
    const concurrent = { ...task, title: "Edited by a teammate" };
    fake.get.mockResolvedValue({ ...detail, tasks: [concurrent] });
    act(() => {
      cache.setQueryData(boardKeys.detail(boardId), {
        ...detail,
        tasks: [concurrent],
      });
    });
    await act(async () => {
      rejectMove(new Error("Move failed"));
      await move;
    });
    expect(result.current.tasks[0]).toMatchObject({
      title: concurrent.title,
      column_id: columnId,
    });
    expect(result.current.moving).toBe(false);
  });
  it("allows only one pending move per board", async () => {
    let resolveMove!: (value: Task) => void;
    fake.move.mockReturnValue(
      new Promise((resolve) => {
        resolveMove = resolve;
      }),
    );
    const { result } = renderHook(() => useBoard(boardId), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.moveTask(task.id, doneId, 500);
      void result.current.moveTask(task.id, columnId, 2000);
    });
    expect(fake.move).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveMove(task);
      await pending;
    });
  });
  it("clears cached board data when access is revoked", async () => {
    const { result } = renderHook(() => useBoard(boardId), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    fake.get.mockRejectedValue(new ApiError("No access", 403));
    act(() => publish("board:access-revoked", { id: boardId }));
    await waitFor(() =>
      expect(cache.getQueryData(boardKeys.detail(boardId))).toBeUndefined(),
    );
  });
});
