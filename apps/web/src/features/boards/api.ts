import {
  z,
  boardSchema,
  boardDetailSchema,
  taskSchema,
  columnSchema,
  memberSchema,
  activitySchema,
  userSchema,
  createBoardSchema,
  updateBoardSchema,
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  updateColumnSchema,
  addMemberSchema,
  generationResponseSchema,
  summarySchema,
  suggestionsSchema,
  generateTasksSchema,
  persistTasksSchema,
  breakdownSchema,
  type CreateBoardInput,
  type UpdateBoardInput,
  type CreateTaskInput,
  type UpdateTaskInput,
  type MoveTaskInput,
  type UpdateColumnInput,
  type TaskFilters,
  type GenerateTasksInput,
  type PersistTasksInput,
  type BreakdownInput,
} from "@kanban/contracts";
import { http } from "../../shared/lib/http";
const success = z.object({ success: z.boolean() });
export const boardApi = {
  list: async (signal?: AbortSignal) =>
    z
      .object({ boards: z.array(boardSchema) })
      .parse((await http.get("/boards", { signal })).data).boards,
  get: async (id: string, signal?: AbortSignal) =>
    boardDetailSchema.parse((await http.get(`/boards/${id}`, { signal })).data),
  create: async (data: CreateBoardInput) =>
    z
      .object({ board: boardSchema })
      .parse((await http.post("/boards", createBoardSchema.parse(data))).data)
      .board,
  update: async (id: string, data: UpdateBoardInput) =>
    z
      .object({ board: boardSchema })
      .parse(
        (await http.patch(`/boards/${id}`, updateBoardSchema.parse(data))).data,
      ).board,
  remove: async (id: string) =>
    success.parse((await http.delete(`/boards/${id}`)).data),
  activity: async (id: string, limit = 50, signal?: AbortSignal) =>
    z
      .object({ activities: z.array(activitySchema) })
      .parse(
        (
          await http.get(`/boards/${id}/activity`, {
            params: { limit },
            signal,
          })
        ).data,
      ).activities,
  addMember: async (id: string, data: z.input<typeof addMemberSchema>) =>
    z
      .object({ member: memberSchema })
      .parse(
        (await http.post(`/boards/${id}/members`, addMemberSchema.parse(data)))
          .data,
      ).member,
  removeMember: async (id: string, userId: string) =>
    success.parse((await http.delete(`/boards/${id}/members/${userId}`)).data),
};
export const taskApi = {
  list: async (id: string, params: TaskFilters = {}) =>
    z
      .object({ tasks: z.array(taskSchema) })
      .parse((await http.get(`/boards/${id}/tasks`, { params })).data).tasks,
  create: async (id: string, data: CreateTaskInput) =>
    z
      .object({ task: taskSchema })
      .parse(
        (await http.post(`/boards/${id}/tasks`, createTaskSchema.parse(data)))
          .data,
      ).task,
  update: async (id: string, taskId: string, data: UpdateTaskInput) =>
    z
      .object({ task: taskSchema })
      .parse(
        (
          await http.patch(
            `/boards/${id}/tasks/${taskId}`,
            updateTaskSchema.parse(data),
          )
        ).data,
      ).task,
  move: async (id: string, taskId: string, data: MoveTaskInput) =>
    z
      .object({ task: taskSchema })
      .parse(
        (
          await http.patch(
            `/boards/${id}/tasks/${taskId}/move`,
            moveTaskSchema.parse(data),
          )
        ).data,
      ).task,
  remove: async (id: string, taskId: string) =>
    success.parse((await http.delete(`/boards/${id}/tasks/${taskId}`)).data),
};
export const columnApi = {
  create: async (id: string, data: { title: string }) =>
    z
      .object({ column: columnSchema })
      .parse((await http.post(`/boards/${id}/columns`, data)).data).column,
  update: async (id: string, columnId: string, data: UpdateColumnInput) =>
    z
      .object({ column: columnSchema })
      .parse(
        (
          await http.patch(
            `/boards/${id}/columns/${columnId}`,
            updateColumnSchema.parse(data),
          )
        ).data,
      ).column,
  remove: async (id: string, columnId: string) =>
    success.parse(
      (await http.delete(`/boards/${id}/columns/${columnId}`)).data,
    ),
};
export const aiApi = {
  generateTasks: async (id: string, data: GenerateTasksInput) =>
    generationResponseSchema.parse(
      (
        await http.post(
          `/boards/${id}/ai/generate-tasks`,
          generateTasksSchema.parse(data),
        )
      ).data,
    ),
  persistTasks: async (id: string, data: PersistTasksInput) =>
    z
      .object({ tasks: z.array(taskSchema), persisted: z.literal(true) })
      .parse(
        (
          await http.post(
            `/boards/${id}/ai/persist-tasks`,
            persistTasksSchema.parse(data),
          )
        ).data,
      ),
  breakdown: async (id: string, data: BreakdownInput) =>
    z
      .object({ subtasks: suggestionsSchema })
      .parse(
        (
          await http.post(
            `/boards/${id}/ai/breakdown`,
            breakdownSchema.parse(data),
          )
        ).data,
      ).subtasks,
  summary: async (id: string) =>
    z
      .object({ summary: summarySchema })
      .parse((await http.post(`/boards/${id}/ai/summary`)).data).summary,
};
export const userApi = {
  search: async (q: string) =>
    z
      .object({ users: z.array(userSchema) })
      .parse((await http.get("/users/search", { params: { q } })).data).users,
};
