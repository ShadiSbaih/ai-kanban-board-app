import type { BoardDetail, Task } from "@kanban/contracts";
export const boardId = "10000000-0000-4000-8000-000000000001";
export const columnId = "20000000-0000-4000-8000-000000000001";
export const doneId = "20000000-0000-4000-8000-000000000002";
export const userId = "30000000-0000-4000-8000-000000000001";
export const task: Task = {
  id: "40000000-0000-4000-8000-000000000001",
  board_id: boardId,
  column_id: columnId,
  title: "Move me",
  description: null,
  priority: "high",
  position: 1000,
  due_date: null,
  assignee_id: null,
  created_by: userId,
  created_at: "2026-11-03T10:00:00.000Z",
  updated_at: "2026-11-03T10:00:00.000Z",
};
export const detail: BoardDetail = {
  board: {
    id: boardId,
    title: "Board",
    description: null,
    color: "#6366f1",
    owner_id: userId,
    created_at: task.created_at,
    updated_at: task.updated_at,
  },
  columns: [
    {
      id: columnId,
      board_id: boardId,
      title: "Todo",
      position: 1000,
      created_at: task.created_at,
    },
    {
      id: doneId,
      board_id: boardId,
      title: "Done",
      position: 2000,
      created_at: task.created_at,
    },
  ],
  tasks: [task],
  members: [],
  role: "owner",
};
