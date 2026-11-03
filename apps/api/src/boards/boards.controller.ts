import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  idSchema,
  createBoardSchema,
  updateBoardSchema,
  type CreateBoardInput,
  type UpdateBoardInput,
} from "@kanban/contracts";
import { SchemaPipe } from "../common/schema.pipe.js";
import { AuthGuard } from "../auth/auth.guard.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { Identity } from "../auth/auth.service.js";
import { BoardGuard } from "./board.guard.js";
import { BoardsService } from "./boards.service.js";

const uuid = new SchemaPipe(idSchema);

@Controller("boards")
@UseGuards(AuthGuard)
export class BoardsController {
  constructor(private readonly boards: BoardsService) {}

  @Get()
  async list(@CurrentUser() user: Identity) {
    return { boards: await this.boards.list(user.id) };
  }

  @Post()
  async create(
    @CurrentUser() user: Identity,
    @Body(new SchemaPipe(createBoardSchema)) data: CreateBoardInput,
  ) {
    return { board: await this.boards.create(user.id, data) };
  }

  @Get(":boardId")
  @UseGuards(BoardGuard)
  get(@Param("boardId", uuid) id: string, @CurrentUser() user: Identity) {
    return this.boards.snapshot(id, user.id);
  }

  @Patch(":boardId")
  @UseGuards(BoardGuard)
  async update(
    @Param("boardId", uuid) id: string,
    @Body(new SchemaPipe(updateBoardSchema)) data: UpdateBoardInput,
  ) {
    return { board: await this.boards.update(id, data) };
  }

  @Delete(":boardId")
  @UseGuards(BoardGuard)
  remove(@Param("boardId", uuid) id: string, @CurrentUser() user: Identity) {
    return this.boards.remove(id, user.id);
  }
}
