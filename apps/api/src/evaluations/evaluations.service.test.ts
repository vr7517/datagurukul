import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { NotificationsService } from "../notifications/notifications.service";
import type { PrismaService } from "../prisma/prisma.service";
import { EvaluationsService } from "./evaluations.service";
import { evaluateSubmissionAgainstRubric } from "./rubric-scorer";

describe("EvaluationsService & Rubric Scorer", () => {
  it("computes weighted rubric score (30/25/20/15/10) with separate efficiency and confidence", () => {
    const firstAttempt = evaluateSubmissionAgainstRubric(
      {
        projectId: "p1",
        technologySlug: "sql",
        executiveSummary:
          "Net revenue dropped despite higher order volume due to discount stacking and Apparel refunds across West and East regions.",
        findingsMarkdown:
          "Category-level SQL aggregation shows discount_amount and refund_amount eroded net_amount.",
        evidenceArtifacts: [{ kind: "SQL_QUERY", title: "Category Margin", reference: "run_1" }],
        completionMinutes: 55,
      },
      0,
    );

    const expectedWeighted = Number(
      (
        (firstAttempt.technicalScore * 30 +
          firstAttempt.businessScore * 25 +
          firstAttempt.outputScore * 20 +
          firstAttempt.problemSolvingScore * 15 +
          firstAttempt.communicationScore * 10) /
        100
      ).toFixed(2),
    );
    expect(firstAttempt.weightedScore).toBe(expectedWeighted);
    expect(firstAttempt.efficiencyMinutes).toBe(55);
    expect(firstAttempt.confidenceScore).toBeLessThan(0.6);

    const thirdAttempt = evaluateSubmissionAgainstRubric(
      {
        projectId: "p1",
        technologySlug: "python",
        executiveSummary:
          "Net revenue dropped despite higher order volume due to discount stacking and Apparel refunds across West and East regions.",
        findingsMarkdown: "Category-level Python analysis confirms margin erosion.",
        evidenceArtifacts: [
          { kind: "PYTHON_SCRIPT", title: "EDA", reference: "run_2" },
          { kind: "CHART", title: "Margin Chart", reference: "chart_1" },
        ],
        completionMinutes: 40,
      },
      2,
    );
    expect(thirdAttempt.confidenceScore).toBeGreaterThan(firstAttempt.confidenceScore);
  });

  it("persists deliverable submission, evaluation run, and audit log", async () => {
    const prisma = {
      rubric: { upsert: vi.fn().mockResolvedValue({ id: "rub_1" }) },
      evaluationRun: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue({ id: "eval_1", result: { weightedScore: 84 } }),
      },
      deliverableSubmission: { create: vi.fn().mockResolvedValue({ id: "sub_1" }) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const notifications = {
      notifyUser: vi.fn().mockResolvedValue(undefined),
    } as unknown as NotificationsService;

    const service = new EvaluationsService(prisma, audit, notifications);
    const run = await service.submitAndEvaluate("u1", "org1", {
      projectId: "p1",
      technologySlug: "sql",
      executiveSummary:
        "Net revenue declined due to discount stacking and refund spikes in Apparel.",
      findingsMarkdown: "Detailed regional breakdown across North, West, South, East.",
      evidenceArtifacts: [{ kind: "SQL_QUERY", title: "Q1", reference: "run_1" }],
      completionMinutes: 50,
    });

    expect(run.id).toBe("eval_1");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DELIVERABLE_EVALUATED" }),
    );
    expect(notifications.notifyUser).toHaveBeenCalled();
  });
});
