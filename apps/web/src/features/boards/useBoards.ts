import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateBoardInput } from "@kanban/contracts";
import { boardApi } from "./api";
import { boardListQuery, boardKeys } from "./queries";
export const useBoards = () => {
  const cache = useQueryClient();
  const query = useQuery(boardListQuery());
  return {
    boards: query.data ?? [],
    loading: query.isPending,
    error: query.error,
    refresh: () => cache.invalidateQueries({ queryKey: boardKeys.list }),
    create: async (data: CreateBoardInput) => {
      const board = await boardApi.create(data);
      await cache.invalidateQueries({ queryKey: boardKeys.list });
      return board;
    },
    remove: async (id: string) => {
      await boardApi.remove(id);
      cache.removeQueries({ queryKey: boardKeys.detail(id) });
      await cache.invalidateQueries({ queryKey: boardKeys.list });
    },
  };
};
