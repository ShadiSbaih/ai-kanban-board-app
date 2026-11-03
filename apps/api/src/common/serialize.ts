import type { z } from "@kanban/contracts";

export function serialize<T>(schema: z.ZodType<T>, value: unknown): T {
  return schema.parse(JSON.parse(JSON.stringify(value)));
}
