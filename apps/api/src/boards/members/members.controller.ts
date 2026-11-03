import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  idSchema,
  addMemberSchema,
  type AddMemberInput,
} from "@kanban/contracts";
import { SchemaPipe } from "../../common/schema.pipe.js";
import { AuthGuard } from "../../auth/auth.guard.js";
import { CurrentUser } from "../../auth/current-user.decorator.js";
import type { Identity } from "../../auth/auth.service.js";
import { BoardGuard } from "../board.guard.js";
import { MembersService } from "./members.service.js";

const uuid = new SchemaPipe(idSchema);

@Controller("boards/:boardId/members")
@UseGuards(AuthGuard, BoardGuard)
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Post()
  async addMember(
    @Param("boardId", uuid) id: string,
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(addMemberSchema)) data: AddMemberInput,
  ) {
    return { member: await this.members.add(id, user, data) };
  }

  @Delete(":userId")
  removeMember(
    @Param("boardId", uuid) id: string,
    @Param("userId", uuid) userId: string,
    @CurrentUser() user: Identity,
  ) {
    return this.members.remove(id, userId, user);
  }
}
