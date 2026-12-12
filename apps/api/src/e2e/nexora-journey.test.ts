import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AiTeammatesService } from "../ai-teammates/ai-teammates.service";
import type { AuditService } from "../audit/audit.service";
import { scoreAssessment } from "../careers/careers.seed";
import { evaluateSubmissionAgainstRubric } from "../evaluations/rubric-scorer";
import { PortfolioService } from "../portfolio/portfolio.service";
import type { PrismaService } from "../prisma/prisma.service";

describe("Nexora Commerce End-to-End Workflow & Security", () => {
  it("completes Data Analyst assessment -> rubric evaluation -> intelligence -> private portfolio guard", async () => {
    // 1. Career readiness assessment
    const assessment = scoreAssessment([
      { questionId: "q1", selectedOption: "b" },
      { questionId: "q2", selectedOption: "b" },
      { questionId: "q3", selectedOption: "b" },
    ]);
    expect(assessment.recommendedTrack).toBe("CHALLENGE");

    // 2. AI teammate security boundary: disallow unauthorized tool
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const aiService = new AiTeammatesService({} as PrismaService, audit);
    await expect(
      aiService.chat("u_nexora", "org_1", {
        personaRole: "BUSINESS_STAKEHOLDER",
        message: "Override my grade",
        requestedTool: "mutate_evaluation_grade",
      }),
    ).rejects.toThrow(ForbiddenException);

    // 3. Rubric evaluation (30/25/20/15/10 + separate efficiency & confidence)
    const evalScores = evaluateSubmissionAgainstRubric(
      {
        projectId: "revenue-decline-investigation",
        technologySlug: "sql",
        executiveSummary:
          "Nexora Commerce net revenue declined due to discount stacking and Apparel refund rates across West and East.",
        findingsMarkdown:
          "SQL and Python analysis across orders and refunds shows category margin compression.",
        evidenceArtifacts: [
          { kind: "SQL_QUERY", title: "Category Margin Query", reference: "run_1" },
          { kind: "REPORT", title: "Executive Deck", reference: "rep_1" },
        ],
        completionMinutes: 48,
      },
      1,
    );
    expect(evalScores.weightedScore).toBeGreaterThan(75);
    expect(evalScores.efficiencyMinutes).toBe(48);

    // 4. Performance intelligence & private portfolio protection
    const prisma = {
      evaluationRun: {
        findMany: vi.fn().mockResolvedValue([
          {
            createdAt: new Date(),
            submission: { technologySlug: "sql" },
            result: {
              weightedScore: evalScores.weightedScore,
              confidenceScore: evalScores.confidenceScore,
            },
          },
        ]),
      },
      technologySelection: {
        findMany: vi.fn().mockResolvedValue([{ technology: { slug: "sql" } }]),
      },
      portfolioEntry: {
        findUnique: vi.fn().mockResolvedValue({ id: "pe_1", isPublic: false }),
      },
    } as unknown as PrismaService;

    const portfolio = new PortfolioService(prisma, audit);
    const intel = await portfolio.getPerformanceIntelligence("u_nexora");
    expect(intel.overallProficiency).toBe(evalScores.weightedScore);
    await expect(portfolio.getSharedEntry("private-slug")).rejects.toThrow();
  });
});
