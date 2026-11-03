import { io, type Socket } from "socket.io-client";
import type {
  ServerToClientEvents,
  ClientToServerEvents,
} from "@kanban/contracts";
import { getToken } from "./http";
let socket: Socket<ServerToClientEvents, ClientToServerEvents> | undefined;
export const getSocket = () =>
  (socket ??= io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5050", {
    autoConnect: false,
    auth: (callback) => callback({ token: getToken() }),
  }));
export const connectSocket = () => {
  const current = getSocket();
  if (!current.connected) current.connect();
  return current;
};
export const disconnectSocket = () => {
  socket?.disconnect();
  socket?.removeAllListeners();
  socket = undefined;
};
