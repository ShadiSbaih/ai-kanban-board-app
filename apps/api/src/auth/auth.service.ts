import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";
import {
  z,
  userSchema,
  type RegisterInput,
  type LoginInput,
} from "@kanban/contracts";
import { DatabaseService } from "../database/database.service.js";
import { serialize } from "../common/serialize.js";

export const identitySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  exp: z.number(),
});
export type Identity = z.infer<typeof identitySchema>;
@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  async register(data: RegisterInput) {
    const user = await this.db.user.create({
      data: {
        name: data.name,
        email: data.email,
        password_hash: await bcrypt.hash(data.password, 10),
      },
    });
    return this.session(user);
  }
  async login(data: LoginInput) {
    const user = await this.db.user.findUnique({
      where: { email: data.email },
    });
    if (!user || !(await bcrypt.compare(data.password, user.password_hash)))
      throw new UnauthorizedException("Invalid email or password");
    return this.session(user);
  }
  private session(user: { id: string; name: string; email: string }) {
    return {
      user: serialize(userSchema, user),
      token: this.jwt.sign({ id: user.id, name: user.name, email: user.email }),
    };
  }
  verify(token: string): Identity {
    try {
      return identitySchema.parse(
        this.jwt.verify(token, { algorithms: ["HS256"] }),
      );
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
  }
  async me(id: string) {
    const user = await this.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("User not found");
    return serialize(userSchema, user);
  }
}
