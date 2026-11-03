import { RequestMethod, type INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { BoardsSocketAdapter } from "../src/boards/boards-socket.adapter.js";
import type { Environment } from "../src/config/environment.js";

export function configureTestApp(app: INestApplication) {
  const config = app.get(ConfigService<Environment, true>);
  const origin = config.get("CLIENT_URL", { infer: true });
  app.setGlobalPrefix("api", {
    exclude: [{ path: "/", method: RequestMethod.GET }],
  });
  app.enableCors({ origin, credentials: true });
  app.useWebSocketAdapter(new BoardsSocketAdapter(app, origin));
  return app;
}
