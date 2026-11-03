import { Injectable, NotFoundException } from "@nestjs/common";
import { columnSchema, type UpdateColumnInput } from "@kanban/contracts";
import { DatabaseService } from "../../database/database.service.js";
import { serialize } from "../../common/serialize.js";
import { BoardsGateway } from "../boards.gateway.js";

@Injectable()
export class ColumnsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: BoardsGateway,
  ) {}

  async create(boardId: string, title: string) {
    const column = await this.db.$transaction(async (tx) => {
      const max = await tx.column.aggregate({
        where: { board_id: boardId },
        _max: { position: true },
      });
      return serialize(
        columnSchema,
        await tx.column.create({
          data: {
            board_id: boardId,
            title,
            position: (max._max.position ?? 0) + 1000,
          },
        }),
      );
    });
    this.gateway.emit(boardId, "column:created", column);
    return column;
  }
  async update(boardId: string, id: string, data: UpdateColumnInput) {
    const column = serialize(
      columnSchema,
      await this.db.column.update({ where: { id, board_id: boardId }, data }),
    );
    this.gateway.emit(boardId, "column:updated", column);
    return column;
  }
  async remove(boardId: string, id: string) {
    const result = await this.db.column.deleteMany({
      where: { id, board_id: boardId },
    });
    if (!result.count) throw new NotFoundException("Column not found");
    this.gateway.emit(boardId, "column:deleted", { id });
    return { success: true };
  }
}
