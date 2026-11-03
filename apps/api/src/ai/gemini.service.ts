import {
  Injectable,
  BadGatewayException,
  ServiceUnavailableException,
  HttpException,
} from "@nestjs/common";
import { GoogleGenAI } from "@google/genai";
import { ConfigService } from "@nestjs/config";
import {
  suggestionsSchema,
  summarySchema,
  type BoardDetail,
  type TaskSuggestion,
  type Summary,
  type z,
} from "@kanban/contracts";
import type { Environment } from "../config/environment.js";

@Injectable()
export class GeminiService {
  constructor(private readonly config: ConfigService<Environment, true>) {}

  private async generate<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
    const apiKey = this.config.get("GEMINI_API_KEY", { infer: true });
    const model = this.config.get("GEMINI_MODEL", { infer: true });
    if (!apiKey || !model)
      throw new ServiceUnavailableException(
        "Configure GEMINI_API_KEY and GEMINI_MODEL to use AI features",
      );
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { timeout: 30_000 },
      });
      const response = await ai.models.generateContent({
        model,
        contents: prompt + "\nReturn only valid JSON, without markdown.",
      });
      const text = (response.text ?? "")
        .replace(/^```(?:json)?\s*|\s*```$/g, "")
        .trim();
      const parsed = schema.safeParse(JSON.parse(text));
      if (!parsed.success)
        throw new BadGatewayException("AI returned an invalid response");
      return parsed.data;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        error &&
        typeof error === "object" &&
        "status" in error &&
        error.status === 429
      )
        throw new HttpException("AI quota exceeded; try again later", 429);
      if (
        error &&
        typeof error === "object" &&
        "status" in error &&
        [400, 401, 403].includes(Number(error.status))
      )
        throw new ServiceUnavailableException(
          "Gemini request rejected; verify GEMINI_API_KEY and GEMINI_MODEL",
        );
      throw new BadGatewayException(
        "AI is temporarily unavailable or returned invalid data",
      );
    }
  }
  generateTasks(goal: string, count: number): Promise<TaskSuggestion[]> {
    return this.generate(
      `Create ${count} actionable Kanban tasks for this project goal: ${JSON.stringify(goal)}. Return an array of objects with title (1-200 characters), description (max 1000 characters), and priority (low, medium, high, or urgent).`,
      suggestionsSchema,
    );
  }
  breakdown(
    title: string,
    description: string | null | undefined,
    count: number,
  ) {
    return this.generateTasks(
      `Split this task into sequential subtasks: ${JSON.stringify({ title, description })}`,
      count,
    );
  }
  summary(board: BoardDetail): Promise<Summary> {
    return this.generate(
      `Summarize this board as a scrum master: ${JSON.stringify({ title: board.board.title, columns: board.columns.map((c) => ({ title: c.title, tasks: board.tasks.filter((t) => t.column_id === c.id).map((t) => ({ title: t.title, priority: t.priority })) })) })}. Return an object with headline (string), completed, inProgress, risks, and recommendations (arrays of strings).`,
      summarySchema,
    );
  }
}
