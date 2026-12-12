import { describe, expect, it } from "vitest";
import { ApiEnvSchema, ServiceHealthSchema } from "./index";

describe("contracts", () => {
  it("validates a valid health payload", () => {
    const parsed = ServiceHealthSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      checks: { database: "ok", redis: "ok" },
    });
    expect(parsed.status).toBe("ok");
  });

  it("applies defaults for ApiEnvSchema", () => {
    const env = ApiEnvSchema.parse({});
    expect(env.NODE_ENV).toBe("development");
    expect(env.API_PORT).toBe(4000);
    expect(env.LOG_LEVEL).toBe("info");
  });
});
