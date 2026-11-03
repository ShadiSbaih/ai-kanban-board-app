import { useEffect } from "react";
import { ApiError } from "../../shared/lib/http";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Task, Member } from "@kanban/contracts";
import { useBoards } from "../boards/useBoards";
import { boardDetailQuery, boardKeys } from "../boards/queries";
export type WorkspaceTask = Task & {
  board_title: string;
  board_color: string;
  status: string;
};
export type WorkspaceMember = Member & { boards: string[] };
export const useWorkspace = () => {
  const list = useBoards();
  const queries = useQueries({
    queries: list.boards.map((b) => boardDetailQuery(b.id)),
  });
  const cache = useQueryClient();
  const denied = (error: unknown) =>
    error instanceof ApiError && [403, 404].includes(error.status ?? 0);
  const revoked = queries
    .flatMap((query, i) => (denied(query.error) ? [list.boards[i].id] : []))
    .join(",");
  useEffect(() => {
    if (!revoked) return;
    const ids = revoked.split(",");
    cache.setQueryData<import("@kanban/contracts").Board[]>(
      boardKeys.list,
      (previous) => previous?.filter((board) => !ids.includes(board.id)),
    );
    for (const id of ids) {
      void cache.cancelQueries({ queryKey: boardKeys.detail(id) });
      cache.removeQueries({ queryKey: boardKeys.detail(id) });
      cache.removeQueries({ queryKey: boardKeys.activity(id) });
    }
    void cache.invalidateQueries({ queryKey: boardKeys.list });
  }, [revoked, cache]);
  const tasks: WorkspaceTask[] = [];
  const members = new Map<string, WorkspaceMember>();
  for (const query of queries) {
    const detail = denied(query.error) ? undefined : query.data;
    if (!detail) continue;
    const columns = new Map(detail.columns.map((c) => [c.id, c.title]));
    tasks.push(
      ...detail.tasks.map((t) => ({
        ...t,
        board_title: detail.board.title,
        board_color: detail.board.color,
        status: columns.get(t.column_id) ?? "",
      })),
    );
    for (const member of detail.members) {
      const existing = members.get(member.id);
      if (existing) existing.boards.push(detail.board.title);
      else members.set(member.id, { ...member, boards: [detail.board.title] });
    }
  }
  return {
    tasks,
    members: [...members.values()],
    boards: list.boards,
    loading: list.loading || queries.some((q) => q.isPending),
    error: list.error ?? queries.find((q) => q.error)?.error,
    retry: () => {
      void list.refresh();
      queries.forEach((q) => {
        void q.refetch();
      });
    },
  };
};
