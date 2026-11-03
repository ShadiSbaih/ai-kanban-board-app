import { Controller, Get } from "@nestjs/common";

@Controller()
export class HealthController {
  @Get()
  root() {
    return { name: "AI Kanban Board API", status: "running" };
  }

  @Get("health")
  health() {
    return { status: "ok" };
  }
}
