import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import type { Environment } from "../src/config/environment.js";
const generate = jest.fn<(_request: unknown) => Promise<{ text: string }>>();
jest.unstable_mockModule("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generate };
  },
}));
const { GeminiService } = await import("../src/ai/gemini.service.js");
let config: ConfigService<Environment, true>;
let service: InstanceType<typeof GeminiService>;
beforeEach(async () => {
  generate.mockReset();
  config = new ConfigService<Environment, true>({
    GEMINI_API_KEY: "unit-test-key",
    GEMINI_MODEL: "unit-test-model",
  });
  const module = await Test.createTestingModule({
    providers: [GeminiService, { provide: ConfigService, useValue: config }],
  }).compile();
  service = module.get(GeminiService);
});
describe("Gemini boundary", () => {
  it("validates structured suggestions", async () => {
    const tasks = [
      { title: "A task", description: "Details", priority: "high" },
    ];
    generate.mockResolvedValue({ text: JSON.stringify(tasks) });
    expect(await service.generateTasks("Goal", 1)).toEqual(tasks);
  });
  it("rejects malformed JSON and invalid task shapes", async () => {
    generate.mockResolvedValueOnce({ text: "not JSON" }).mockResolvedValueOnce({
      text: JSON.stringify([{ title: "", priority: "other" }]),
    });
    await expect(service.generateTasks("Goal", 1)).rejects.toMatchObject({
      status: 502,
    });
    await expect(service.generateTasks("Goal", 1)).rejects.toMatchObject({
      status: 502,
    });
  });
  it("returns an AI-only configuration error without contacting a provider", async () => {
    config.set("GEMINI_API_KEY", "");
    await expect(service.generateTasks("Goal", 1)).rejects.toMatchObject({
      status: 503,
    });
    expect(generate).not.toHaveBeenCalled();
  });
  it("keeps quota errors actionable", async () => {
    generate.mockRejectedValue({ status: 429 });
    await expect(service.generateTasks("Goal", 1)).rejects.toMatchObject({
      status: 429,
    });
  });
});
