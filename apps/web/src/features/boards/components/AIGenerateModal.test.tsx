import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AIGenerateModal from "./AIGenerateModal";
import { aiApi } from "../api";
import { detail, boardId } from "../../../test/fixtures";
vi.mock("../api", () => ({
  aiApi: { generateTasks: vi.fn(), persistTasks: vi.fn() },
}));
const preview = [
  {
    title: "Reviewed",
    description: "Keep exactly this",
    priority: "high" as const,
  },
];
beforeEach(() => {
  vi.mocked(aiApi.generateTasks).mockResolvedValue({
    tasks: preview,
    persisted: false,
  });
  vi.mocked(aiApi.persistTasks).mockResolvedValue({
    tasks: [],
    persisted: true,
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("saves reviewed suggestions without generating again", async () => {
  render(
    <AIGenerateModal
      open
      onClose={vi.fn()}
      boardId={boardId}
      columns={detail.columns}
    />,
  );
  fireEvent.change(
    screen.getByPlaceholderText("e.g. Build an e-commerce checkout flow"),
    { target: { value: "A goal" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "Generate tasks" }));
  await screen.findByText("Reviewed");
  fireEvent.click(screen.getByRole("button", { name: /Add all to/ }));
  await waitFor(() =>
    expect(aiApi.persistTasks).toHaveBeenCalledWith(boardId, {
      column_id: detail.columns[0].id,
      tasks: preview,
    }),
  );
  expect(aiApi.generateTasks).toHaveBeenCalledTimes(1);
});
it("keeps the preview available when saving fails", async () => {
  vi.mocked(aiApi.persistTasks).mockRejectedValue(new Error("Offline"));
  render(
    <AIGenerateModal
      open
      onClose={vi.fn()}
      boardId={boardId}
      columns={detail.columns}
    />,
  );
  fireEvent.change(
    screen.getByPlaceholderText("e.g. Build an e-commerce checkout flow"),
    { target: { value: "A goal" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "Generate tasks" }));
  await screen.findByText("Reviewed");
  fireEvent.click(screen.getByRole("button", { name: /Add all to/ }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /Add all to/ })).toBeEnabled(),
  );
  expect(screen.getByText("Reviewed")).toBeInTheDocument();
  expect(aiApi.generateTasks).toHaveBeenCalledTimes(1);
});

it("keeps a reviewed preview when a teammate changes a column title", async () => {
  const view = render(
    <AIGenerateModal
      open
      onClose={vi.fn()}
      boardId={boardId}
      columns={detail.columns}
    />,
  );
  fireEvent.change(
    screen.getByPlaceholderText("e.g. Build an e-commerce checkout flow"),
    { target: { value: "A goal" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "Generate tasks" }));
  await screen.findByText("Reviewed");
  view.rerender(
    <AIGenerateModal
      open
      onClose={vi.fn()}
      boardId={boardId}
      columns={detail.columns.map((column) => ({
        ...column,
        title: column.title + " renamed",
      }))}
    />,
  );
  expect(screen.getByText("Reviewed")).toBeInTheDocument();
  expect(screen.getByDisplayValue("A goal")).toBeInTheDocument();
});
