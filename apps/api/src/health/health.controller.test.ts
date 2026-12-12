import { describe, expect, it } from "vitest";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  it("returns ok status for api service", () => {
    const controller = new HealthController();
    const res = controller.getHealth();
    expect(res.status).toBe("ok");
    expect(res.service).toBe("api");
  });
});
