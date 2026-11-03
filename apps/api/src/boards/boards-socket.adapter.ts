import type { INestApplication } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { Server, type ServerOptions } from "socket.io";

export class BoardsSocketAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly origin: string,
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions) {
    return new Server(this.httpServer && port === 0 ? this.httpServer : port, {
      ...options,
      cors: { origin: this.origin, credentials: true },
    });
  }
}
