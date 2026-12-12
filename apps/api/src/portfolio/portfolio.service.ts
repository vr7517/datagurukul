import { randomBytes } from "node:crypto";
import { Injectable, NotFoundException } from "@nestjs/common";
import type { PublishPortfolioEntryRequest } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getPerformanceIntelligence(userId: string) {
    const [runs, selections] = await Promise.all([
      this.prisma.evaluationRun.findMany({
        where: { userId },
        include: { result: true, submission: true },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.technologySelection.findMany({
        where: { userId },
        include: { technology: true },
      }),
    ]);

    const preferredSlugs = new Set(selections.map((s) => s.technology.slug));
    const techMap = new Map<
      string,
      { scores: number[]; confidenceSum: number; lastUsedAt: Date | null }
    >();

    for (const run of runs) {
      if (!run.result) continue;
      const slug = run.submission.technologySlug;
      const entry = techMap.get(slug) ?? { scores: [], confidenceSum: 0, lastUsedAt: null };
      entry.scores.push(run.result.weightedScore);
      entry.confidenceSum += run.result.confidenceScore;
      if (!entry.lastUsedAt || run.createdAt > entry.lastUsedAt) {
        entry.lastUsedAt = run.createdAt;
      }
      techMap.set(slug, entry);
    }

    const technologyComparisons = Array.from(
      new Set([...preferredSlugs, ...techMap.keys()]),
    ).map((slug) => {
      const stats = techMap.get(slug);
      const avgProficiency =
        stats && stats.scores.length > 0
          ? Number((stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length).toFixed(2))
          : 0;
      const avgConfidence =
        stats && stats.scores.length > 0
          ? Number((stats.confidenceSum / stats.scores.length).toFixed(2))
          : 0;
      return {
        technologySlug: slug,
        isPreferred: preferredSlugs.has(slug),
        demonstratedProficiency: avgProficiency,
        attemptCount: stats?.scores.length ?? 0,
        evidenceConfidence: avgConfidence,
        lastEvidencedAt: stats?.lastUsedAt?.toISOString() ?? null,
      };
    });

    const scoredRuns = runs.filter((r) => r.result !== null);
    const overallProficiency =
      scoredRuns.length > 0
        ? Number(
            (
              scoredRuns.reduce((sum, r) => sum + (r.result?.weightedScore ?? 0), 0) /
              scoredRuns.length
            ).toFixed(2),
          )
        : 0;
    const evidenceConfidence =
      scoredRuns.length > 0
        ? Number(
            (
              scoredRuns.reduce((sum, r) => sum + (r.result?.confidenceScore ?? 0), 0) /
              scoredRuns.length
            ).toFixed(2),
          )
        : 0;

    const adaptabilityScore = Number(Math.min(100, techMap.size * 30).toFixed(2));
    const readinessStatus =
      overallProficiency >= 80 && evidenceConfidence >= 0.6
        ? "JOB_READY"
        : overallProficiency >= 60
          ? "DEVELOPING"
          : "EMERGING";

    return {
      overallProficiency,
      adaptabilityScore,
      evidenceConfidence,
      evidenceRecencyAt: scoredRuns[0]?.createdAt.toISOString() ?? null,
      readinessStatus,
      technologyComparisons,
    };
  }

  async generateReportCard(userId: string, careerSlug: string) {
    const intel = await this.getPerformanceIntelligence(userId);
    return this.prisma.reportCard.create({
      data: {
        userId,
        careerSlug,
        readinessStatus: intel.readinessStatus,
        overallProficiency: intel.overallProficiency,
        adaptabilityScore: intel.adaptabilityScore,
        evidenceConfidence: intel.evidenceConfidence,
        strengths:
          intel.overallProficiency >= 75
            ? ["Structured Root-Cause Reasoning", "SQL/Python Evidence Capture"]
            : ["Active Investigation Engagement"],
        improvementAreas:
          intel.evidenceConfidence < 0.6
            ? ["Build multi-attempt evidence across additional technologies"]
            : ["Continue executive storytelling refinement"],
      },
    });
  }

  async publishPortfolioEntry(
    userId: string,
    organizationId: string | null,
    input: PublishPortfolioEntryRequest,
  ) {
    const intel = await this.getPerformanceIntelligence(userId);
    const shareSlug = `${input.projectId}-${randomBytes(4).toString("hex")}`;

    const entry = await this.prisma.portfolioEntry.create({
      data: {
        userId,
        projectId: input.projectId,
        title: input.title,
        companyName: input.companyName,
        verifiedSummary: input.verifiedSummary,
        technologies: input.technologies,
        weightedScore: intel.overallProficiency,
        shareSlug,
        isPublic: input.isPublic,
      },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "PORTFOLIO_ENTRY_CREATED",
      resourceType: "PortfolioEntry",
      resourceId: entry.id,
      metadata: { isPublic: input.isPublic, shareSlug },
    });

    return entry;
  }

  async getMyPortfolio(userId: string) {
    return this.prisma.portfolioEntry.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async getSharedEntry(shareSlug: string) {
    const entry = await this.prisma.portfolioEntry.findUnique({
      where: { shareSlug },
    });
    if (!entry || !entry.isPublic) {
      throw new NotFoundException("Shared portfolio entry not found");
    }
    return {
      title: entry.title,
      companyName: entry.companyName,
      verifiedSummary: entry.verifiedSummary,
      technologies: entry.technologies,
      weightedScore: entry.weightedScore,
      createdAt: entry.createdAt,
    };
  }
}
