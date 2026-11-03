import {
  Injectable,
  type ExecutionContext,
  type CanActivate,
  UnauthorizedException,
} from "@nestjs/common";
import type { IncomingMessage } from "node:http";
import { AuthService, type Identity } from "./auth.service.js";

export interface AuthRequest extends IncomingMessage {
  params: Record<string, string>;
  user: Identity;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException("Authentication required");
    req.user = this.auth.verify(token);
    return true;
  }
}
