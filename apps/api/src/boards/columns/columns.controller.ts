import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  idSchema,
  createColumnSchema,
  updateColumnSchema,
  type UpdateColumnInput,
} from "@kanban/contracts";
import { SchemaPipe } from "../../common/schema.pipe.js";
import { AuthGuard } from "../../auth/auth.guard.js";
import { BoardGuard } from "../board.guard.js";
import { ColumnsService } from "./columns.service.js";

const uuid = new SchemaPipe(idSchema);

@Controller("boards/:boardId/columns")
@UseGuards(AuthGuard, BoardGuard)
export class ColumnsController {
  constructor(private readonly columns: ColumnsService) {}

  @Post()
  async createColumn(
    @Param("boardId", uuid) id: string,
    @Body(new SchemaPipe(createColumnSchema)) data: { title: string },
  ) {
    return { column: await this.columns.create(id, data.title) };
  }

  @Patch(":columnId")
  async updateColumn(
    @Param("boardId", uuid) id: string,
    @Param("columnId", uuid) columnId: string,
    @Body(new SchemaPipe(updateColumnSchema)) data: UpdateColumnInput,
  ) {
    return { column: await this.columns.update(id, columnId, data) };
  }

  @Delete(":columnId")
  deleteColumn(
    @Param("boardId", uuid) id: string,
    @Param("columnId", uuid) columnId: string,
  ) {
    return this.columns.remove(id, columnId);
  }
}
