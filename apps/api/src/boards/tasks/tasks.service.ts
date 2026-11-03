import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import {
  taskSchema,
  type CreateTaskInput,
  type UpdateTaskInput,
  type MoveTaskInput,
  type TaskFilters,
  type TaskSuggestion,
} from "@kanban/contracts";
import { DatabaseService } from "../../database/database.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { Identity } from "../../auth/auth.service.js";
import { serialize } from "../../common/serialize.js";
import { BoardsGateway } from "../boards.gateway.js";
import { ActivityService } from "../activity/activity.service.js";

const include = { assignee: true } as const;
type TaskRow = Prisma.TaskGetPayload<{ include: typeof include }>;
const serializeTask = (t: TaskRow) =>
  serialize(taskSchema, {
    ...t,
    assignee_name: t.assignee?.name ?? null,
    assignee_email: t.assignee?.email ?? null,
    assignee_avatar: t.assignee?.avatar_url ?? null,
  });
@Injectable()
export class TasksService {
  constructor(
    private readonly db: DatabaseService,
    private readonly activity: ActivityService,
    private readonly gateway: BoardsGateway,
  ) {}

  private async validate(
    tx: Prisma.TransactionClient,
    boardId: string,
    columnId?: string,
    assigneeId?: string | null,
  ) {
    if (
      columnId &&
      !(await tx.column.findFirst({
        where: { id: columnId, board_id: boardId },
      }))
    )
      throw new BadRequestException("Column does not belong to this board");
    if (
      assigneeId &&
      !(await tx.boardMember.findUnique({
        where: { board_id_user_id: { board_id: boardId, user_id: assigneeId } },
      }))
    )
      throw new BadRequestException("Assignee does not belong to this board");
  }
  private async existing(
    tx: Prisma.TransactionClient,
    boardId: string,
    id: string,
  ) {
    const task = await tx.task.findFirst({ where: { id, board_id: boardId } });
    if (!task) throw new NotFoundException("Task not found");
    return task;
  }
  async list(boardId: string, filters: TaskFilters) {
    const rows = await this.db.task.findMany({
      where: {
        board_id: boardId,
        priority: filters.priority,
        column_id: filters.column,
        assignee_id: filters.assignee,
        ...(filters.q
          ? {
              OR: [
                { title: { contains: filters.q, mode: "insensitive" } },
                { description: { contains: filters.q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include,
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    return rows.map(serializeTask);
  }
  async create(boardId: string, user: Identity, data: CreateTaskInput) {
    const result = await this.db.$transaction(async (tx) => {
      await this.validate(tx, boardId, data.column_id, data.assignee_id);
      const max = await tx.task.aggregate({
        where: { column_id: data.column_id },
        _max: { position: true },
      });
      const task = serializeTask(
        await tx.task.create({
          data: {
            ...data,
            board_id: boardId,
            created_by: user.id,
            position: (max._max.position ?? 0) + 1000,
          },
          include,
        }),
      );
      const activity = await this.activity.record(
        tx,
        boardId,
        user.id,
        "task.created",
        `${user.name} created "${task.title}"`,
        { taskId: task.id },
      );
      return { task, activity };
    });
    this.gateway.emit(boardId, "task:created", result.task);
    this.gateway.emit(boardId, "activity:new", result.activity);
    return result.task;
  }
  async update(boardId: string, id: string, data: UpdateTaskInput) {
    const task = await this.db.$transaction(async (tx) => {
      await this.existing(tx, boardId, id);
      await this.validate(tx, boardId, undefined, data.assignee_id);
      return serializeTask(
        await tx.task.update({ where: { id }, data, include }),
      );
    });
    this.gateway.emit(boardId, "task:updated", task);
    return task;
  }
  async move(boardId: string, id: string, user: Identity, data: MoveTaskInput) {
    const result = await this.db.$transaction(async (tx) => {
      const previous = await this.existing(tx, boardId, id);
      await this.validate(tx, boardId, data.column_id);
      const task = serializeTask(
        await tx.task.update({ where: { id }, data, include }),
      );
      const column = await tx.column.findUniqueOrThrow({
        where: { id: data.column_id },
      });
      const activity =
        previous.column_id !== data.column_id
          ? await this.activity.record(
              tx,
              boardId,
              user.id,
              "task.moved",
              `${user.name} moved "${task.title}" to ${column.title}`,
              { taskId: id, columnId: data.column_id },
            )
          : null;
      return { task, activity };
    });
    this.gateway.emit(boardId, "task:moved", result.task);
    if (result.activity)
      this.gateway.emit(boardId, "activity:new", result.activity);
    return result.task;
  }
  async remove(boardId: string, id: string, user: Identity) {
    const activity = await this.db.$transaction(async (tx) => {
      const task = await this.existing(tx, boardId, id);
      await tx.task.delete({ where: { id } });
      return this.activity.record(
        tx,
        boardId,
        user.id,
        "task.deleted",
        `${user.name} deleted "${task.title}"`,
        { taskId: id },
      );
    });
    this.gateway.emit(boardId, "task:deleted", { id });
    this.gateway.emit(boardId, "activity:new", activity);
    return { success: true };
  }
  async batch(
    boardId: string,
    columnId: string,
    user: Identity,
    suggestions: TaskSuggestion[],
    goal?: string,
  ) {
    const result = await this.db.$transaction(async (tx) => {
      await this.validate(tx, boardId, columnId);
      const max = await tx.task.aggregate({
        where: { column_id: columnId },
        _max: { position: true },
      });
      const tasks = [];
      for (const [i, task] of suggestions.entries())
        tasks.push(
          serializeTask(
            await tx.task.create({
              data: {
                ...task,
                board_id: boardId,
                column_id: columnId,
                created_by: user.id,
                position: (max._max.position ?? 0) + (i + 1) * 1000,
              },
              include,
            }),
          ),
        );
      const activity = await this.activity.record(
        tx,
        boardId,
        user.id,
        "ai.generated_tasks",
        `${user.name} generated ${tasks.length} tasks with AI`,
        { count: tasks.length, ...(goal ? { goal } : {}) },
      );
      return { tasks, activity };
    });
    for (const task of result.tasks)
      this.gateway.emit(boardId, "task:created", task);
    this.gateway.emit(boardId, "activity:new", result.activity);
    return result.tasks;
  }
  async forBreakdown(boardId: string, id: string) {
    return this.existing(this.db, boardId, id);
  }
}
