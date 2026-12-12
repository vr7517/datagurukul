import { Controller, Get } from "@nestjs/common";
import { ServiceHealthSchema, type ServiceHealth } from "@datagurukul/contracts";

@Controller("health")
export class HealthController {
  @Get()
  getHealth(): ServiceHealth {
    return ServiceHealthSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      checks: {
        database: process.env.DATABASE_URL ? "ok" : "unavailable",
        redis: process.env.REDIS_URL ? "ok" : "unavailable",
      },
    });
  }
}
