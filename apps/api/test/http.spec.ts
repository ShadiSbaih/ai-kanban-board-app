import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { configureTestApp } from "./create-test-app.js";
import { DatabaseService } from "../src/database/database.service.js";
import { AuthService } from "../src/auth/auth.service.js";
import { updateTaskSchema } from "@kanban/contracts";
describe("HTTP boundaries", () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue({})
      .compile();
    app = configureTestApp(module.createNestApplication({ logger: false }));
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });
  it("boots and exposes health", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/health")
      .expect(200);
    expect(response.body).toEqual({ status: "ok" });
    const root = await request(app.getHttpServer()).get("/").expect(200);
    expect(root.body.status).toBe("running");
  });
  it("returns the public error envelope for unauthenticated and unknown routes", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/boards")
      .expect(401);
    expect(response.body).toEqual({ error: "Authentication required" });
    const missing = await request(app.getHttpServer())
      .get("/api/missing")
      .expect(404);
    expect(typeof missing.body.error).toBe("string");
  });
  it("validates registration before any database operation", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ name: "", email: "invalid", password: "short" })
      .expect(400);
    expect(response.body.error).toContain("email");
  });
  it("rejects malformed tokens", () => {
    expect(() => app.get(AuthService).verify("invalid")).toThrow(
      "Invalid or expired token",
    );
  });
  it("distinguishes absent PATCH fields from explicit null", () => {
    expect(updateTaskSchema.parse({ title: "Changed" })).toEqual({
      title: "Changed",
    });
    expect(
      updateTaskSchema.parse({
        description: null,
        assignee_id: null,
        due_date: null,
      }),
    ).toEqual({ description: null, assignee_id: null, due_date: null });
  });
});
