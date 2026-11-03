import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { memberSchema, type AddMemberInput } from "@kanban/contracts";
import { DatabaseService } from "../../database/database.service.js";
import type { Identity } from "../../auth/auth.service.js";
import { serialize } from "../../common/serialize.js";
import { BoardAccessService } from "../board-access.service.js";
import { BoardsGateway } from "../boards.gateway.js";
import { ActivityService } from "../activity/activity.service.js";

@Injectable()
export class MembersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly access: BoardAccessService,
    private readonly gateway: BoardsGateway,
    private readonly activity: ActivityService,
  ) {}

  async add(boardId: string, actor: Identity, data: AddMemberInput) {
    const board = await this.access.manage(boardId, actor.id);
    const user = await this.db.user.findUnique({
      where: { email: data.email },
    });
    if (!user) throw new NotFoundException("No user found with that email");
    if (user.id === board.owner_id)
      throw new BadRequestException("Cannot change the board owner role");
    const result = await this.db.$transaction(async (tx) => {
      const member = await tx.boardMember.upsert({
        where: { board_id_user_id: { board_id: boardId, user_id: user.id } },
        create: { board_id: boardId, user_id: user.id, role: data.role },
        update: { role: data.role },
      });
      const activity = await this.activity.record(
        tx,
        boardId,
        actor.id,
        "member.added",
        `${actor.name} added ${user.name} to the board`,
        { memberId: user.id },
      );
      return {
        member: serialize(memberSchema, { ...user, ...member, id: user.id }),
        activity,
      };
    });
    this.gateway.emit(boardId, "member:updated", { boardId });
    this.gateway.emit(boardId, "activity:new", result.activity);
    return result.member;
  }
  async remove(boardId: string, userId: string, actor: Identity) {
    const board = await this.access.manage(boardId, actor.id);
    if (userId === board.owner_id)
      throw new BadRequestException("Cannot remove the board owner");
    await this.db.$transaction(async (tx) => {
      await tx.boardMember.deleteMany({
        where: { board_id: boardId, user_id: userId },
      });
      await tx.task.updateMany({
        where: { board_id: boardId, assignee_id: userId },
        data: { assignee_id: null },
      });
    });
    await this.gateway.evict(boardId, userId);
    this.gateway.emit(boardId, "member:removed", { boardId });
    return { success: true };
  }
}
