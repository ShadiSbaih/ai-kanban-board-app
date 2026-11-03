import { Get, Controller, Param, Query, UseGuards } from "@nestjs/common";
import { z, idSchema } from "@kanban/contracts";
import { SchemaPipe } from "../../common/schema.pipe.js";
import { AuthGuard } from "../../auth/auth.guard.js";
import { BoardGuard } from "../board.guard.js";
import { ActivityService } from "./activity.service.js";

@Controller("boards/:boardId/activity")
@UseGuards(AuthGuard, BoardGuard)
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  async activities(
    @Param("boardId", new SchemaPipe(idSchema)) id: string,
    @Query(
      "limit",
      new SchemaPipe(z.coerce.number().int().min(1).max(100).default(30)),
    )
    limit: number,
  ) {
    return { activities: await this.activity.list(id, limit) };
  }
}
