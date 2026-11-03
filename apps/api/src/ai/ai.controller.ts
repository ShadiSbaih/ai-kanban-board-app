import {
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { ServerResponse } from "node:http";
import {
  idSchema,
  generateTasksSchema,
  persistTasksSchema,
  breakdownSchema,
  type z,
} from "@kanban/contracts";
import { SchemaPipe } from "../common/schema.pipe.js";
import { AuthGuard } from "../auth/auth.guard.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { Identity } from "../auth/auth.service.js";
import { BoardGuard } from "../boards/board.guard.js";
import { BoardsService } from "../boards/boards.service.js";
import { TasksService } from "../boards/tasks/tasks.service.js";
import { GeminiService } from "./gemini.service.js";

@Controller("boards/:boardId/ai")
@UseGuards(AuthGuard, BoardGuard)
export class AiController {
  constructor(
    private readonly ai: GeminiService,
    private readonly boards: BoardsService,
    private readonly tasks: TasksService,
  ) {}

  @Post("generate-tasks")
  async generate(
    @Param("boardId", new SchemaPipe(idSchema)) id: string,
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(generateTasksSchema))
    body: z.infer<typeof generateTasksSchema>,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const tasks = await this.ai.generateTasks(body.goal, body.count);
    if (!body.column_id) {
      response.statusCode = 200;
      return { tasks, persisted: false };
    }
    return {
      tasks: await this.tasks.batch(id, body.column_id, user, tasks, body.goal),
      persisted: true,
    };
  }

  @Post("persist-tasks")
  async persist(
    @Param("boardId", new SchemaPipe(idSchema)) id: string,
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(persistTasksSchema))
    body: z.infer<typeof persistTasksSchema>,
  ) {
    return {
      tasks: await this.tasks.batch(id, body.column_id, user, body.tasks),
      persisted: true,
    };
  }

  @Post("breakdown")
  @HttpCode(200)
  async breakdown(
    @Param("boardId", new SchemaPipe(idSchema)) id: string,
    @Body(new SchemaPipe(breakdownSchema))
    body: z.infer<typeof breakdownSchema>,
  ) {
    const task = body.taskId
      ? await this.tasks.forBreakdown(id, body.taskId)
      : { title: body.title!, description: body.description };
    return {
      subtasks: await this.ai.breakdown(
        task.title,
        task.description,
        body.count,
      ),
    };
  }

  @Post("summary")
  @HttpCode(200)
  async summary(
    @Param("boardId", new SchemaPipe(idSchema)) id: string,
    @CurrentUser() user: Identity,
  ) {
    return {
      summary: await this.ai.summary(await this.boards.snapshot(id, user.id)),
    };
  }
}
