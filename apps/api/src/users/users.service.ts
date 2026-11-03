import { Injectable } from "@nestjs/common";
import { userSchema, z } from "@kanban/contracts";
import { DatabaseService } from "../database/database.service.js";
import { serialize } from "../common/serialize.js";

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async search(q: string) {
    if (q.trim().length < 2) return [];
    return serialize(
      z.array(userSchema),
      await this.db.user.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 10,
      }),
    );
  }
}
