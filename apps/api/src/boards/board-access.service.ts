import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";

@Injectable()
export class BoardAccessService {
  constructor(private readonly db: DatabaseService) {}

  async require(boardId: string, userId: string) {
    const board = await this.db.board.findUnique({
      where: { id: boardId },
      include: { members: { where: { user_id: userId } } },
    });
    if (!board) throw new NotFoundException("Board not found");
    const role = board.owner_id === userId ? "owner" : board.members[0]?.role;
    if (!role) throw new ForbiddenException("No access to this board");
    return { ...board, role };
  }
  async manage(boardId: string, userId: string) {
    const board = await this.require(boardId, userId);
    if (board.role !== "owner" && board.role !== "admin")
      throw new ForbiddenException("Only owners or admins can manage members");
    return board;
  }
}
