import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
const apiUrl = "http://127.0.0.1:5057/api";
test("landing, registration, board/task creation, dragging, AI preview and workspace navigation", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: /get started/i }).first(),
  ).toBeVisible();
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Browser Tester");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`${randomUUID()}@browser.test`);
  await page.getByLabel("Password", { exact: true }).fill("browser-password");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL(/dashboard$/);
  await page
    .locator("header")
    .getByRole("button", { name: "New board", exact: true })
    .click();
  await page.getByLabel("Board name").fill("Browser board");
  await page.getByRole("button", { name: "Create board", exact: true }).click();
  await expect(page).toHaveURL(/board\//);
  const boardId = page.url().split("/").pop()!;
  const token = await page.evaluate(() => localStorage.getItem("kanban_token"));
  const headers = { Authorization: `Bearer ${token}` };
  const todo = page
    .locator("[data-column-id]")
    .filter({ has: page.getByRole("heading", { name: "Todo", exact: true }) });
  await todo
    .getByRole("button", { name: "Add task", exact: true })
    .first()
    .click();
  await page.getByLabel("Title", { exact: true }).fill("Task to drag");
  await page.getByLabel("Due date").fill("2026-11-10");
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(page.getByText("Task to drag", { exact: true })).toBeVisible();
  const done = page
    .locator("[data-column-id]")
    .filter({ has: page.getByRole("heading", { name: "Done", exact: true }) });
  await done.scrollIntoViewIfNeeded();
  const target = await done.boundingBox();
  const card = page
    .locator("[data-task-id]")
    .filter({ hasText: "Task to drag" });
  await card.scrollIntoViewIfNeeded();
  const source = await card.boundingBox();
  if (!source || !target) throw new Error("Drag targets were not rendered");
  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    source.x + source.width / 2 + 10,
    source.y + source.height / 2,
    { steps: 3 },
  );
  await page.mouse.move(target.x + target.width / 2, target.y + 160, {
    steps: 20,
  });
  await page.mouse.up();
  await expect(done.getByText("Task to drag", { exact: true })).toBeVisible();
  await page.reload();
  await expect(done.getByText("Task to drag", { exact: true })).toBeVisible();
  let generations = 0;
  const suggestions = [
    {
      title: "Reviewed in browser",
      description: "Exact preview",
      priority: "high",
    },
  ];
  await page.route("**/ai/generate-tasks", (route) => {
    generations++;
    return route.fulfill({ json: { tasks: suggestions, persisted: false } });
  });
  await page.getByRole("button", { name: "AI tasks", exact: true }).click();
  await page.getByLabel("Project goal").fill("Test preview");
  await page
    .getByRole("button", { name: "Generate tasks", exact: true })
    .click();
  await expect(
    page.getByText("Reviewed in browser", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Add all to/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(generations).toBe(1);
  const response = await request.get(`${apiUrl}/boards/${boardId}`, {
    headers,
  });
  expect(response.ok()).toBe(true);
  const data = await response.json();
  expect(
    data.tasks.some(
      (task: { title: string }) => task.title === suggestions[0].title,
    ),
  ).toBe(true);
  for (const [path, title] of [
    ["my-tasks", "My Tasks"],
    ["calendar", "Calendar"],
    ["team", "Team"],
    ["settings", "Settings"],
    ["dashboard", "Dashboard"],
  ]) {
    await page.goto(`/${path}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
  await request.delete(`${apiUrl}/boards/${boardId}`, { headers });
});
test("login and logout clear protected access", async ({ page, request }) => {
  const email = `${randomUUID()}@browser.test`;
  await request.post(`${apiUrl}/auth/register`, {
    data: { name: "Login Tester", email, password: "browser-password" },
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("browser-password");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/login$/);
  expect(
    await page.evaluate(() => localStorage.getItem("kanban_token")),
  ).toBeNull();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login$/);
});
