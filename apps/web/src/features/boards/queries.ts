import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { boardApi } from "./api";
import { ApiError } from "../../shared/lib/http";
export const boardKeys = {
  list: ["boards"] as const,
  detail: (id: string) => ["board", id] as const,
  activity: (id: string) => ["activity", id] as const,
};
const retry = (count: number, error: Error) =>
  !(error instanceof ApiError && [401, 403, 404].includes(error.status ?? 0)) &&
  count < 2;
export const boardListQuery = () =>
  queryOptions({
    queryKey: boardKeys.list,
    queryFn: ({ signal }) => boardApi.list(signal),
    staleTime: 30_000,
    retry,
  });
export const boardDetailQuery = (id: string) =>
  queryOptions({
    queryKey: boardKeys.detail(id),
    queryFn: ({ signal }) => boardApi.get(id, signal),
    staleTime: 30_000,
    retry,
  });
export const activityQuery = (id: string) =>
  queryOptions({
    queryKey: boardKeys.activity(id),
    queryFn: ({ signal }) => boardApi.activity(id, 50, signal),
    retry,
  });
export const refreshBoard = async (cache: QueryClient, id: string) => {
  await Promise.all([
    cache.invalidateQueries({ queryKey: boardKeys.detail(id) }),
    cache.invalidateQueries({ queryKey: boardKeys.list }),
    cache.invalidateQueries({ queryKey: boardKeys.activity(id) }),
  ]);
};
