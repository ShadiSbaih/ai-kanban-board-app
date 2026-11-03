import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { BoardAccessService } from "./board-access.service.js";
import { BoardGuard } from "./board.guard.js";
import { BoardsGateway } from "./boards.gateway.js";
import { BoardsService } from "./boards.service.js";
import { BoardsController } from "./boards.controller.js";
import { TasksService } from "./tasks/tasks.service.js";
import { ColumnsService } from "./columns/columns.service.js";
import { MembersService } from "./members/members.service.js";
import { ActivityService } from "./activity/activity.service.js";
import { TasksController } from "./tasks/tasks.controller.js";
import { ColumnsController } from "./columns/columns.controller.js";
import { MembersController } from "./members/members.controller.js";
import { ActivityController } from "./activity/activity.controller.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [
    BoardsController,
    TasksController,
    ColumnsController,
    MembersController,
    ActivityController,
  ],
  providers: [
    BoardAccessService,
    BoardGuard,
    BoardsGateway,
    BoardsService,
    TasksService,
    ColumnsService,
    MembersService,
    ActivityService,
  ],
  exports: [BoardAccessService, BoardGuard, BoardsService, TasksService],
})
export class BoardsModule {}
