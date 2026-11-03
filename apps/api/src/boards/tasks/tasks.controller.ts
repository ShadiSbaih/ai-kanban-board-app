import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  idSchema,
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  taskFiltersSchema,
  type CreateTaskInput,
  type UpdateTaskInput,
  type MoveTaskInput,
  type TaskFilters,
} from "@kanban/contracts";
import { SchemaPipe } from "../../common/schema.pipe.js";
import { AuthGuard } from "../../auth/auth.guard.js";
import { CurrentUser } from "../../auth/current-user.decorator.js";
import type { Identity } from "../../auth/auth.service.js";
import { BoardGuard } from "../board.guard.js";
import { TasksService } from "./tasks.service.js";

const uuid = new SchemaPipe(idSchema);

@Controller("boards/:boardId/tasks")
@UseGuards(AuthGuard, BoardGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  async listTasks(
    @Param("boardId", uuid) id: string,
    @Query(new SchemaPipe(taskFiltersSchema)) filters: TaskFilters,
  ) {
    return { tasks: await this.tasks.list(id, filters) };
  }

  @Post()
  async createTask(
    @Param("boardId", uuid) id: string,
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(createTaskSchema)) data: CreateTaskInput,
  ) {
    return { task: await this.tasks.create(id, user, data) };
  }

  @Patch(":taskId")
  async updateTask(
    @Param("boardId", uuid) id: string,
    @Param("taskId", uuid) taskId: string,
    @Body(new SchemaPipe(updateTaskSchema)) data: UpdateTaskInput,
  ) {
    return { task: await this.tasks.update(id, taskId, data) };
  }

  @Patch(":taskId/move")
  async moveTask(
    @Param("boardId", uuid) id: string,
    @Param("taskId", uuid) taskId: string,
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(moveTaskSchema)) data: MoveTaskInput,
  ) {
    return { task: await this.tasks.move(id, taskId, user, data) };
  }

  @Delete(":taskId")
  deleteTask(
    @Param("boardId", uuid) id: string,
    @Param("taskId", uuid) taskId: string,
    @CurrentUser() user: Identity,
  ) {
    return this.tasks.remove(id, taskId, user);
  }
}
