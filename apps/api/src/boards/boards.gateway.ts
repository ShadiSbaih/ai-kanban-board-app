import {
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayInit,
} from "@nestjs/websockets";
import { Server, type Socket } from "socket.io";
import {
  cursorSchema,
  idSchema,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type JoinAck,
} from "@kanban/contracts";
import { AuthService, type Identity } from "../auth/auth.service.js";
import { BoardAccessService } from "./board-access.service.js";

type BoardSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
const room = (id: string) => `board:${id}`;
@WebSocketGateway()
export class BoardsGateway implements OnGatewayInit {
  @WebSocketServer() server!: Server<
    ClientToServerEvents,
    ServerToClientEvents
  >;
  constructor(
    private readonly auth: AuthService,
    private readonly access: BoardAccessService,
  ) {}
  afterInit(server: Server<ClientToServerEvents, ServerToClientEvents>) {
    server.use((socket, next) => {
      try {
        socket.data.user = this.auth.verify(
          String(socket.handshake.auth.token ?? ""),
        );
        next();
      } catch {
        next(new Error("Invalid or expired token"));
      }
    });
    server.on("connection", (socket) => {
      const user = socket.data.user as Identity;
      const desiredBoards = new Set<string>();
      const expiry = setTimeout(
        () => socket.disconnect(true),
        Math.max(0, user.exp * 1000 - Date.now()),
      );
      socket.on("board:join", (id, ack) => {
        if (idSchema.safeParse(id).success) desiredBoards.add(id);
        void this.join(socket, id, ack, desiredBoards);
      });
      socket.on("board:leave", (id) => {
        if (idSchema.safeParse(id).success) {
          desiredBoards.delete(id);
          void this.leave(socket, id);
        }
      });
      socket.on("presence:cursor", (value) => {
        void this.cursor(socket, value);
      });
      socket.on("disconnecting", () => {
        clearTimeout(expiry);
        desiredBoards.clear();
        for (const r of socket.rooms)
          if (r.startsWith("board:")) void this.leave(socket, r.slice(6));
      });
    });
  }
  private async join(
    socket: BoardSocket,
    id: string,
    ack: ((result: JoinAck) => void) | undefined,
    desiredBoards: ReadonlySet<string>,
  ) {
    try {
      idSchema.parse(id);
      const user = socket.data.user as Identity;
      await this.access.require(id, user.id);
      if (!desiredBoards.has(id) || !socket.connected) {
        ack?.({ ok: false, error: "Join cancelled" });
        return;
      }
      await socket.join(room(id));
      await this.access.require(id, user.id);
      if (!desiredBoards.has(id) || !socket.connected) {
        await socket.leave(room(id));
        ack?.({ ok: false, error: "Join cancelled" });
        return;
      }
      socket.to(room(id)).emit("presence:join", {
        boardId: id,
        user: { id: user.id, name: user.name },
      });
      const viewers = new Map<string, { id: string; name: string }>();
      for (const s of await this.server.in(room(id)).fetchSockets()) {
        const other = s.data.user as Identity;
        if (other.id !== user.id)
          viewers.set(other.id, { id: other.id, name: other.name });
      }
      socket.emit("presence:sync", {
        boardId: id,
        users: [...viewers.values()],
      });
      ack?.({ ok: true });
    } catch {
      if (idSchema.safeParse(id).success) await socket.leave(room(id));
      ack?.({ ok: false, error: "No access to this board" });
    }
  }
  private async leave(socket: BoardSocket, id: string) {
    if (!socket.rooms.has(room(id))) return;
    const user = socket.data.user as Identity;
    await socket.leave(room(id));
    const remains = (await this.server.in(room(id)).fetchSockets()).some(
      (s) => s.data.user.id === user.id,
    );
    if (!remains)
      this.server.to(room(id)).emit("presence:leave", {
        boardId: id,
        user: { id: user.id, name: user.name },
      });
  }
  private async cursor(socket: BoardSocket, value: unknown) {
    const result = cursorSchema.safeParse(value);
    if (!result.success || !socket.rooms.has(room(result.data.boardId))) return;
    try {
      await this.access.require(
        result.data.boardId,
        (socket.data.user as Identity).id,
      );
    } catch {
      await this.leave(socket, result.data.boardId);
      return;
    }
    const user = socket.data.user as Identity;
    socket.to(room(result.data.boardId)).emit("presence:cursor", {
      ...result.data,
      user: { id: user.id, name: user.name },
    });
  }
  emit<E extends keyof ServerToClientEvents>(
    id: string,
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ) {
    this.server?.to(room(id)).emit(event, ...args);
  }
  async evict(boardId: string, userId?: string) {
    for (const socket of await this.server.in(room(boardId)).fetchSockets()) {
      if (!userId || socket.data.user.id === userId) {
        if (userId) socket.emit("board:access-revoked", { id: boardId });
        await socket.leave(room(boardId));
      }
    }
    if (userId)
      this.server
        .to(room(boardId))
        .emit("presence:leave", { boardId, user: { id: userId, name: "" } });
  }
}
