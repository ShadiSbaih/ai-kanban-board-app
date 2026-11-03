import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { z } from "@kanban/contracts";
import { AuthGuard } from "../auth/auth.guard.js";
import { SchemaPipe } from "../common/schema.pipe.js";
import { UsersService } from "./users.service.js";

@Controller("users")
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("search")
  async search(
    @Query("q", new SchemaPipe(z.string().max(200).default(""))) q: string,
  ) {
    return { users: await this.users.search(q) };
  }
}
