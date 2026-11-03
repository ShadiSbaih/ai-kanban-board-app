import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import type {
  Task,
  Member,
  BoardDetail,
  CreateTaskInput,
  UpdateTaskInput,
  Viewer,
  ServerToClientEvents,
} from "@kanban/contracts";
import { taskApi, columnApi } from "./api";
import { boardDetailQuery, boardKeys, refreshBoard } from "./queries";
import { ApiError, errorMessage } from "../../shared/lib/http";
import { connectSocket } from "../../shared/lib/socket";
export interface PendingMove {
  taskId: string;
  columnId: string;
  position: number;
}
export const overlayMove = (tasks: Task[], move: PendingMove | null) =>
  move
    ? tasks.map((t) =>
        t.id === move.taskId
          ? { ...t, column_id: move.columnId, position: move.position }
          : t,
      )
    : tasks;
export const useBoard = (boardId: string) => {
  const query = useQuery(boardDetailQuery(boardId));
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [presence, setPresence] = useState<Viewer[]>([]);
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const moving = useRef(false);
  useEffect(() => {
    const socket = connectSocket();
    let active = true;
    setPresence([]);
    const revoke = () => {
      if (!active) return;
      void cache.cancelQueries({ queryKey: boardKeys.detail(boardId) });
      cache.removeQueries({ queryKey: boardKeys.detail(boardId) });
      cache.removeQueries({ queryKey: boardKeys.activity(boardId) });
      void cache.invalidateQueries({ queryKey: boardKeys.list });
      navigate("/dashboard", { replace: true });
    };
    const refresh = () => {
      if (active) void refreshBoard(cache, boardId);
    };
    const join = () =>
      socket.emit("board:join", boardId, (result) => {
        if (!active) return;
        if (!result.ok) revoke();
        else refresh();
      });
    const deleted = ({ id }: { id: string }) => {
      if (id === boardId) revoke();
    };
    const sync: ServerToClientEvents["presence:sync"] = (data) => {
      if (data.boardId === boardId) setPresence(data.users);
    };
    const entered: ServerToClientEvents["presence:join"] = (data) => {
      if (data.boardId === boardId)
        setPresence((p) =>
          p.some((u) => u.id === data.user.id) ? p : [...p, data.user],
        );
    };
    const left: ServerToClientEvents["presence:leave"] = (data) => {
      if (data.boardId === boardId)
        setPresence((p) => p.filter((u) => u.id !== data.user.id));
    };
    const events = [
      "task:created",
      "task:updated",
      "task:moved",
      "task:deleted",
      "column:created",
      "column:updated",
      "column:deleted",
      "board:updated",
      "member:updated",
      "member:removed",
      "activity:new",
    ] as const;
    events.forEach((event) => socket.on(event, refresh));
    socket.on("connect", join);
    socket.on("board:deleted", deleted);
    socket.on("board:access-revoked", deleted);
    socket.on("presence:sync", sync);
    socket.on("presence:join", entered);
    socket.on("presence:leave", left);
    if (socket.connected) join();
    return () => {
      active = false;
      socket.emit("board:leave", boardId);
      events.forEach((event) => socket.off(event, refresh));
      socket.off("connect", join);
      socket.off("board:deleted", deleted);
      socket.off("board:access-revoked", deleted);
      socket.off("presence:sync", sync);
      socket.off("presence:join", entered);
      socket.off("presence:leave", left);
    };
  }, [boardId, cache, navigate]);
  useEffect(() => {
    if (
      query.error instanceof ApiError &&
      [403, 404].includes(query.error.status ?? 0)
    ) {
      cache.removeQueries({ queryKey: boardKeys.detail(boardId) });
      void cache.invalidateQueries({ queryKey: boardKeys.list });
      navigate("/dashboard", { replace: true });
    }
  }, [query.error, boardId, cache, navigate]);
  const mutate = async <T>(operation: () => Promise<T>) => {
    try {
      const result = await operation();
      await refreshBoard(cache, boardId);
      return result;
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };
  const moveTask = async (
    taskId: string,
    columnId: string,
    position: number,
  ) => {
    if (moving.current) return;
    moving.current = true;
    setPendingMove({ taskId, columnId, position });
    try {
      await taskApi.move(boardId, taskId, { column_id: columnId, position });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      await refreshBoard(cache, boardId);
      moving.current = false;
      setPendingMove(null);
    }
  };
  return {
    board: query.data?.board ?? null,
    columns: query.data?.columns ?? [],
    tasks: overlayMove(query.data?.tasks ?? [], pendingMove),
    members: query.data?.members ?? [],
    role: query.data?.role ?? "member",
    loading: query.isPending,
    error: query.error?.message,
    presence,
    moving: !!pendingMove,
    createTask: (data: CreateTaskInput) =>
      mutate(() => taskApi.create(boardId, data)),
    updateTask: (id: string, data: UpdateTaskInput) =>
      mutate(() => taskApi.update(boardId, id, data)),
    deleteTask: (id: string) => mutate(() => taskApi.remove(boardId, id)),
    moveTask,
    addColumn: (title: string) =>
      mutate(() => columnApi.create(boardId, { title })),
    renameColumn: (id: string, title: string) =>
      mutate(() => columnApi.update(boardId, id, { title })),
    deleteColumn: (id: string) => mutate(() => columnApi.remove(boardId, id)),
    setMembers: (value: Member[] | ((previous: Member[]) => Member[])) =>
      cache.setQueryData<BoardDetail>(boardKeys.detail(boardId), (previous) =>
        previous
          ? {
              ...previous,
              members:
                typeof value === "function" ? value(previous.members) : value,
            }
          : previous,
      ),
    refresh: () => refreshBoard(cache, boardId),
  };
};
export type BoardActions = ReturnType<typeof useBoard>;
