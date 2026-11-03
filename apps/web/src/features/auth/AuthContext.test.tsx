import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { authApi } from "./api";
import { userId } from "../../test/fixtures";
vi.mock("./api", () => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn() },
}));
vi.mock("../../shared/lib/socket", () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
}));
const user = {
  id: userId,
  name: "User",
  email: "user@test.local",
  avatar_url: null,
};
let cache: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={cache}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
beforeEach(() => {
  localStorage.clear();
  cache = new QueryClient();
  vi.mocked(authApi.login).mockResolvedValue({ user, token: "test-token" });
});
afterEach(() => {
  cleanup();
  cache.clear();
  vi.clearAllMocks();
});
it("clears server data when logging in as another session and when logging out", async () => {
  const { result } = renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));
  cache.setQueryData(["board", "old-session"], { private: true });
  await act(async () => {
    await result.current.login({
      email: user.email,
      password: "test-password",
    });
  });
  expect(result.current.user).toEqual(user);
  expect(cache.getQueryData(["board", "old-session"])).toBeUndefined();
  expect(localStorage.getItem("kanban_token")).toBe("test-token");
  cache.setQueryData(["board", "new-session"], { private: true });
  act(() => result.current.logout());
  expect(result.current.user).toBeNull();
  expect(localStorage.getItem("kanban_token")).toBeNull();
  expect(cache.getQueryCache().getAll()).toHaveLength(0);
});
