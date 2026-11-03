import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  registerSchema,
  loginSchema,
  type RegisterInput,
  type LoginInput,
} from "@kanban/contracts";
import { SchemaPipe } from "../common/schema.pipe.js";
import { AuthService, type Identity } from "./auth.service.js";
import { AuthGuard } from "./auth.guard.js";
import { CurrentUser } from "./current-user.decorator.js";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  register(@Body(new SchemaPipe(registerSchema)) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body(new SchemaPipe(loginSchema)) body: LoginInput) {
    return this.auth.login(body);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: Identity) {
    return { user: await this.auth.me(user.id) };
  }
}
