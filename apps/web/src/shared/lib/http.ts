import axios from "axios";
export const getToken = () => localStorage.getItem("kanban_token");
export const setToken = (token: string) =>
  localStorage.setItem("kanban_token", token);
export const clearToken = () => localStorage.removeItem("kanban_token");
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
}
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5050/api",
});
http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const status = axios.isAxiosError(error)
      ? error.response?.status
      : undefined;
    const data: unknown = axios.isAxiosError(error)
      ? error.response?.data
      : undefined;
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : errorMessage(error);
    if (status === 401 && getToken()) {
      clearToken();
      window.dispatchEvent(new Event("kanban:unauthorized"));
    }
    return Promise.reject(new ApiError(message, status));
  },
);
