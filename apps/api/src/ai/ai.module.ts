import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { BoardsModule } from "../boards/boards.module.js";
import { AiController } from "./ai.controller.js";
import { GeminiService } from "./gemini.service.js";

@Module({
  imports: [AuthModule, BoardsModule],
  controllers: [AiController],
  providers: [GeminiService],
})
export class AiModule {}
