import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import type { Environment } from "./config/environment.js";
import { BoardsSocketAdapter } from "./boards/boards-socket.adapter.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService<Environment, true>);
  const origin = config.get("CLIENT_URL", { infer: true });

  app.setGlobalPrefix("api", {
    exclude: [{ path: "/", method: RequestMethod.GET }],
  });
  app.enableCors({ origin, credentials: true });
  app.useWebSocketAdapter(new BoardsSocketAdapter(app, origin));
  app.enableShutdownHooks();

  await app.listen(config.get("PORT", { infer: true }));
}

await bootstrap();
