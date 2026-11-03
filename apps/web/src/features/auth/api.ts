import {
  z,
  registerSchema,
  loginSchema,
  authResponseSchema,
  userSchema,
  type RegisterInput,
  type LoginInput,
} from "@kanban/contracts";
import { http } from "../../shared/lib/http";
export const authApi = {
  register: async (data: RegisterInput) =>
    authResponseSchema.parse(
      (await http.post("/auth/register", registerSchema.parse(data))).data,
    ),
  login: async (data: LoginInput) =>
    authResponseSchema.parse(
      (await http.post("/auth/login", loginSchema.parse(data))).data,
    ),
  me: async () =>
    z.object({ user: userSchema }).parse((await http.get("/auth/me")).data)
      .user,
};
