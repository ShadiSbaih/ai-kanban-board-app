import { z } from "@kanban/contracts";

export const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5050),
  CLIENT_URL: z.url().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*(ms|s|m|h|d|w|y)$/)
    .default("7d"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
});

export type Environment = z.infer<typeof environmentSchema>;
