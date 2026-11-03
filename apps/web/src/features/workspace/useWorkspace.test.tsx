import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useWorkspace } from "./useWorkspace";
import { boardApi } from "../boards/api";
import { boardKeys } from "../boards/queries";
import { detail, boardId } from "../../test/fixtures";
vi.mock("../boards/api", () => ({ boardApi: { list: vi.fn(), get: vi.fn() } }));
let cache: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={cache}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  cache = new QueryClient();
  vi.mocked(boardApi.list).mockResolvedValue([detail.board]);
  vi.mocked(boardApi.get).mockResolvedValue(detail);
});
afterEach(() => {
  cleanup();
  cache.clear();
  vi.clearAllMocks();
});
it("reuses a fresh board snapshot rather than fetching every board on every screen mount", async () => {
  cache.setQueryData(boardKeys.detail(boardId), detail);
  const { result } = renderHook(useWorkspace, { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.tasks[0]).toMatchObject({
    board_title: detail.board.title,
    status: "Todo",
  });
  expect(boardApi.get).not.toHaveBeenCalled();
});
it("deduplicates simultaneous workspace consumers", async () => {
  const { result } = renderHook(
    () => ({ first: useWorkspace(), second: useWorkspace() }),
    { wrapper },
  );
  await waitFor(() =>
    expect(result.current.first.loading || result.current.second.loading).toBe(
      false,
    ),
  );
  expect(boardApi.get).toHaveBeenCalledTimes(1);
  expect(result.current.first.tasks).toEqual(result.current.second.tasks);
});
