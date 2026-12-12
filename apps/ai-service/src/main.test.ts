import { describe, expect, it } from "vitest";
import { MockLlmAdapter } from "./adapter";
import { buildAiHealthPayload } from "./main";

describe("ai-service", () => {
  it("returns ok health payload", () => {
    const health = buildAiHealthPayload();
    expect(health.status).toBe("ok");
    expect(health.service).toBe("ai-service");
  });

  it("generates response via provider-independent adapter", async () => {
    const adapter = new MockLlmAdapter();
    const result = await adapter.generate([{ role: "user", content: "Explain revenue drop" }]);
    expect(result.content).toContain("Explain revenue drop");
  });
});
