import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { idSchema } from "@kanban/contracts";
import type { AuthRequest } from "../auth/auth.guard.js";
import { SchemaPipe } from "../common/schema.pipe.js";
import { BoardAccessService } from "./board-access.service.js";

@Injectable()
export class BoardGuard implements CanActivate {
  constructor(private readonly access: BoardAccessService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    await this.access.require(
      new SchemaPipe(idSchema).transform(req.params.boardId),
      req.user.id,
    );
    return true;
  }
}
