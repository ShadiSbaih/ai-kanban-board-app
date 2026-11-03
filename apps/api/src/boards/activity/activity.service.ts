import { Injectable } from "@nestjs/common";
import { activitySchema, z } from "@kanban/contracts";
import { DatabaseService } from "../../database/database.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { serialize } from "../../common/serialize.js";

@Injectable()
export class ActivityService {
  constructor(private readonly db: DatabaseService) {}

  async record(
    tx: Prisma.TransactionClient,
    board_id: string,
    user_id: string,
    action: string,
    message: string,
    metadata: Prisma.InputJsonObject = {},
  ) {
    return serialize(
      activitySchema,
      await tx.activity
        .create({
          data: { board_id, user_id, action, message, metadata },
          include: { user: true },
        })
        .then((row) => ({
          ...row,
          user_name: row.user?.name,
          user_avatar: row.user?.avatar_url,
        })),
    );
  }
  async list(board_id: string, limit: number) {
    const rows = await this.db.activity.findMany({
      where: { board_id },
      take: limit,
      orderBy: { created_at: "desc" },
      include: { user: true },
    });
    return serialize(
      z.array(activitySchema),
      rows.map((row) => ({
        ...row,
        user_name: row.user?.name ?? null,
        user_avatar: row.user?.avatar_url ?? null,
      })),
    );
  }
}
