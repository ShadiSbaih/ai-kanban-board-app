import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER } from "@nestjs/core";
import { AuthModule } from "./auth/auth.module.js";
import { UsersModule } from "./users/users.module.js";
import { BoardsModule } from "./boards/boards.module.js";
import { AiModule } from "./ai/ai.module.js";
import { environmentSchema } from "./config/environment.js";
import { HttpErrorFilter } from "./common/http-error.filter.js";
import { HealthController } from "./health/health.controller.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    AuthModule,
    UsersModule,
    BoardsModule,
    AiModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: HttpErrorFilter }],
})
export class AppModule {}
