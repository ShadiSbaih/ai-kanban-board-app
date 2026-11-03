import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User, LoginInput, RegisterInput } from "@kanban/contracts";
import { authApi } from "./api";
import { getToken, setToken, clearToken } from "../../shared/lib/http";
import { connectSocket, disconnectSocket } from "../../shared/lib/socket";
interface Session {
  user: User | null;
  loading: boolean;
  login: (data: LoginInput) => Promise<User>;
  register: (data: RegisterInput) => Promise<User>;
  logout: () => void;
}
const AuthContext = createContext<Session | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const cache = useQueryClient();
  const logout = () => {
    clearToken();
    disconnectSocket();
    void cache.cancelQueries();
    cache.clear();
    setUser(null);
  };
  useEffect(() => {
    let alive = true;
    if (!getToken()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((u) => {
        if (alive) {
          setUser(u);
          connectSocket();
        }
      })
      .catch(() => {
        if (alive) clearToken();
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    const expire = () => logout();
    window.addEventListener("kanban:unauthorized", expire);
    return () => window.removeEventListener("kanban:unauthorized", expire);
  });
  const accept = (session: { user: User; token: string }) => {
    cache.clear();
    disconnectSocket();
    setToken(session.token);
    setUser(session.user);
    connectSocket();
    return session.user;
  };
  return (
    <AuthContext
      value={{
        user,
        loading,
        login: async (data) => accept(await authApi.login(data)),
        register: async (data) => accept(await authApi.register(data)),
        logout,
      }}
    >
      {children}
    </AuthContext>
  );
}
export const useAuth = () => {
  const session = useContext(AuthContext);
  if (!session) throw new Error("AuthProvider is missing");
  return session;
};
