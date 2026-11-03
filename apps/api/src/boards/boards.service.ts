import { Injectable, ForbiddenException } from "@nestjs/common";
import {
  boardSchema,
  boardDetailSchema,
  z,
  type CreateBoardInput,
  type UpdateBoardInput,
} from "@kanban/contracts";
import { DatabaseService } from "../database/database.service.js";
import { serialize } from "../common/serialize.js";
import { BoardAccessService } from "./board-access.service.js";
import { BoardsGateway } from "./boards.gateway.js";

@Injectable()
export class BoardsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly access: BoardAccessService,
    private readonly gateway: BoardsGateway,
  ) {}

  async list(userId: string) {
    const rows = await this.db.board.findMany({
      where: {
        OR: [{ owner_id: userId }, { members: { some: { user_id: userId } } }],
      },
      include: { _count: { select: { tasks: true, members: true } } },
      orderBy: { updated_at: "desc" },
    });
    return serialize(
      z.array(boardSchema),
      rows.map((b) => ({
        ...b,
        is_owner: b.owner_id === userId,
        task_count: String(b._count.tasks),
        member_count: String(b._count.members),
      })),
    );
  }
  async create(userId: string, data: CreateBoardInput) {
    return serialize(
      boardSchema,
      await this.db.$transaction((tx) =>
        tx.board.create({
          data: {
            ...data,
            owner_id: userId,
            members: { create: { user_id: userId, role: "owner" } },
            columns: {
              create: ["Todo", "In Progress", "Review", "Done"].map(
                (title, i) => ({ title, position: (i + 1) * 1000 }),
              ),
            },
          },
        }),
      ),
    );
  }
  async snapshot(id: string, userId: string) {
    const access = await this.access.require(id, userId);
    const board = await this.db.board.findUniqueOrThrow({
      where: { id },
      include: {
        columns: { orderBy: { position: "asc" } },
        tasks: {
          orderBy: [{ position: "asc" }, { id: "asc" }],
          include: { assignee: true },
        },
        members: { include: { user: true }, orderBy: { joined_at: "asc" } },
      },
    });
    return serialize(boardDetailSchema, {
      board,
      columns: board.columns,
      tasks: board.tasks.map((t) => ({
        ...t,
        assignee_name: t.assignee?.name ?? null,
        assignee_email: t.assignee?.email ?? null,
        assignee_avatar: t.assignee?.avatar_url ?? null,
      })),
      members: board.members.map((m) => ({
        ...m.user,
        role: m.role,
        joined_at: m.joined_at,
      })),
      role: access.role,
    });
  }
  async update(id: string, data: UpdateBoardInput) {
    const board = serialize(
      boardSchema,
      await this.db.board.update({ where: { id }, data }),
    );
    this.gateway.emit(id, "board:updated", board);
    return board;
  }
  async remove(id: string, userId: string) {
    if ((await this.access.require(id, userId)).role !== "owner")
      throw new ForbiddenException("Only the owner can delete this board");
    await this.db.board.delete({ where: { id } });
    this.gateway.emit(id, "board:deleted", { id });
    await this.gateway.evict(id);
    return { success: true };
  }
}
