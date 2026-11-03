import { z } from "zod";
export { z };
export const idSchema = z.uuid();
export const roleSchema = z.enum(["owner", "admin", "member"]);
export const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);
const title = z.string().trim().min(1).max(200);
const description = z.string().max(10000).nullable();
const email = z.email().trim().toLowerCase();
const date = z.iso.datetime({ offset: true });
export const userSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  avatar_url: z.string().nullable(),
  created_at: date.optional(),
});
export const memberSchema = userSchema.extend({
  role: roleSchema,
  joined_at: date.optional(),
});
export const boardSchema = z.object({
  id: idSchema,
  title: z.string(),
  description: z.string().nullable(),
  color: z.string(),
  owner_id: idSchema,
  created_at: date,
  updated_at: date,
  is_owner: z.boolean().optional(),
  task_count: z.union([z.string(), z.number()]).optional(),
  member_count: z.union([z.string(), z.number()]).optional(),
});
export const columnSchema = z.object({
  id: idSchema,
  board_id: idSchema,
  title: z.string(),
  position: z.number(),
  created_at: date,
});
export const taskSchema = z.object({
  id: idSchema,
  board_id: idSchema,
  column_id: idSchema,
  title: z.string(),
  description: z.string().nullable(),
  priority: prioritySchema,
  due_date: date.nullable(),
  assignee_id: idSchema.nullable(),
  position: z.number(),
  created_by: idSchema.nullable(),
  created_at: date,
  updated_at: date,
  assignee_name: z.string().nullable().optional(),
  assignee_email: z.string().nullable().optional(),
  assignee_avatar: z.string().nullable().optional(),
});
export const activitySchema = z.object({
  id: idSchema,
  board_id: idSchema,
  user_id: idSchema.nullable(),
  action: z.string(),
  message: z.string(),
  metadata: z.json().nullable(),
  created_at: date,
  user_name: z.string().nullable().optional(),
  user_avatar: z.string().nullable().optional(),
});
export const boardDetailSchema = z.object({
  board: boardSchema,
  columns: z.array(columnSchema),
  tasks: z.array(taskSchema),
  members: z.array(memberSchema),
  role: roleSchema,
});
export const registerSchema = z.object({
  name: title,
  email,
  password: z.string().min(6).max(72),
});
export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});
export const authResponseSchema = z.object({
  user: userSchema,
  token: z.string(),
});
export const createBoardSchema = z.object({
  title,
  description: description.optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});
export const updateBoardSchema = createBoardSchema.partial();
export const createColumnSchema = z.object({ title });
export const updateColumnSchema = createColumnSchema
  .extend({ position: z.number().finite() })
  .partial();
export const createTaskSchema = z.object({
  column_id: idSchema,
  title,
  description: description.optional(),
  priority: prioritySchema.optional(),
  due_date: date.nullable().optional(),
  assignee_id: idSchema.nullable().optional(),
});
export const updateTaskSchema = createTaskSchema
  .omit({ column_id: true })
  .partial();
export const moveTaskSchema = z.object({
  column_id: idSchema,
  position: z.number().finite(),
});
export const addMemberSchema = z.object({
  email,
  role: z.enum(["admin", "member"]).default("member"),
});
export const taskFiltersSchema = z.object({
  priority: prioritySchema.optional(),
  assignee: idSchema.optional(),
  column: idSchema.optional(),
  q: z.string().max(200).optional(),
});
export const suggestionSchema = z.object({
  title,
  description: z.string().trim().max(1000),
  priority: prioritySchema,
});
export const suggestionsSchema = z.array(suggestionSchema).min(1).max(15);
export const generateTasksSchema = z.object({
  goal: z.string().trim().min(1).max(5000),
  count: z.number().int().min(1).max(15).default(6),
  column_id: idSchema.optional(),
});
export const persistTasksSchema = z.object({
  column_id: idSchema,
  tasks: suggestionsSchema,
});
export const breakdownSchema = z
  .object({
    taskId: idSchema.optional(),
    title: title.optional(),
    description: description.optional(),
    count: z.number().int().min(1).max(12).default(5),
  })
  .refine((x) => x.taskId || x.title, "A task title or taskId is required");
export const summarySchema = z.object({
  headline: z.string(),
  completed: z.array(z.string()),
  inProgress: z.array(z.string()),
  risks: z.array(z.string()),
  recommendations: z.array(z.string()),
});
export const generationResponseSchema = z.discriminatedUnion("persisted", [
  z.object({ persisted: z.literal(false), tasks: suggestionsSchema }),
  z.object({ persisted: z.literal(true), tasks: z.array(taskSchema) }),
]);
export const errorSchema = z.object({ error: z.string() });
export type User = z.infer<typeof userSchema>;
export type Member = z.infer<typeof memberSchema>;
export type Role = z.infer<typeof roleSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type Board = z.infer<typeof boardSchema>;
export type BoardColumn = z.infer<typeof columnSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type BoardDetail = z.infer<typeof boardDetailSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type TaskFilters = z.infer<typeof taskFiltersSchema>;
export type TaskSuggestion = z.infer<typeof suggestionSchema>;
export type GenerateTasksInput = z.input<typeof generateTasksSchema>;
export type PersistTasksInput = z.infer<typeof persistTasksSchema>;
export type BreakdownInput = z.input<typeof breakdownSchema>;
export type Summary = z.infer<typeof summarySchema>;
export type Viewer = Pick<User, "id" | "name">;
export type JoinAck = { ok: boolean; error?: string };
export const cursorSchema = z.object({
  boardId: idSchema,
  x: z.number().finite(),
  y: z.number().finite(),
});
export interface ClientToServerEvents {
  "board:join": (boardId: string, ack: (result: JoinAck) => void) => void;
  "board:leave": (boardId: string) => void;
  "presence:cursor": (cursor: z.infer<typeof cursorSchema>) => void;
}
export interface ServerToClientEvents {
  "board:updated": (board: Board) => void;
  "board:deleted": (data: { id: string }) => void;
  "board:access-revoked": (data: { id: string }) => void;
  "member:updated": (data: { boardId: string }) => void;
  "member:removed": (data: { boardId: string }) => void;
  "column:created": (column: BoardColumn) => void;
  "column:updated": (column: BoardColumn) => void;
  "column:deleted": (data: { id: string }) => void;
  "task:created": (task: Task) => void;
  "task:updated": (task: Task) => void;
  "task:moved": (task: Task) => void;
  "task:deleted": (data: { id: string }) => void;
  "activity:new": (activity: Activity) => void;
  "presence:sync": (data: { boardId: string; users: Viewer[] }) => void;
  "presence:join": (data: { boardId: string; user: Viewer }) => void;
  "presence:leave": (data: { boardId: string; user: Viewer }) => void;
  "presence:cursor": (data: {
    boardId: string;
    user: Viewer;
    x: number;
    y: number;
  }) => void;
}
