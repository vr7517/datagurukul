import { describe, expect, it } from "vitest";
import { getWorkerStatus, QUEUE_NAMES } from "./main";

describe("worker", () => {
  it("exposes expected queue names", () => {
    const status = getWorkerStatus();
    expect(status.status).toBe("ok");
    expect(status.queues).toContain(QUEUE_NAMES.EVALUATION);
    expect(status.queues).toContain(QUEUE_NAMES.OUTBOX);
  });
});
