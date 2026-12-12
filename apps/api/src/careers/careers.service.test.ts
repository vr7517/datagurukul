import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { scoreAssessment } from "./careers.seed";
import { CareersService } from "./careers.service";

describe("CareersService & assessment scoring", () => {
  it("scores Data Analyst assessment and recommends appropriate track", () => {
    const high = scoreAssessment([
      { questionId: "q1", selectedOption: "b" },
      { questionId: "q2", selectedOption: "b" },
      { questionId: "q3", selectedOption: "b" },
    ]);
    expect(high.score).toBe(100);
    expect(high.recommendedTrack).toBe("CHALLENGE");

    const low = scoreAssessment([{ questionId: "q1", selectedOption: "a" }]);
    expect(low.score).toBe(0);
    expect(low.recommendedTrack).toBe("GUIDED");
  });

  it("enrolls user and tracks pathway step completion", async () => {
    const prisma = {
      careerStream: {
        findUnique: vi.fn().mockResolvedValue({
          id: "cs_1",
          slug: "data-analyst",
          steps: [{ id: "step_1" }, { id: "step_2" }],
        }),
      },
      userCareerEnrollment: {
        upsert: vi.fn().mockResolvedValue({ id: "enr_1", progressPercent: 0 }),
        findUnique: vi.fn().mockResolvedValue({
          id: "enr_1",
          completedStepIds: [],
          progressPercent: 0,
        }),
        update: vi.fn().mockResolvedValue({
          id: "enr_1",
          completedStepIds: ["step_1"],
          progressPercent: 50,
          status: "ACTIVE",
        }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new CareersService(prisma, audit);
    const enrollment = await service.enrollUser("u_1", "org_1", "data-analyst");
    expect(enrollment.id).toBe("enr_1");

    const updated = await service.completeStep("u_1", {
      careerStreamSlug: "data-analyst",
      completedStepId: "step_1",
    });
    expect(updated.progressPercent).toBe(50);
  });
});
