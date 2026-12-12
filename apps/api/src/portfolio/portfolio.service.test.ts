import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { PortfolioService } from "./portfolio.service";

describe("PortfolioService", () => {
  it("separates technology preference from demonstrated proficiency", async () => {
    const prisma = {
      evaluationRun: {
        findMany: vi.fn().mockResolvedValue([
          {
            createdAt: new Date("2026-12-10T10:00:00Z"),
            submission: { technologySlug: "sql" },
            result: { weightedScore: 86, confidenceScore: 0.72 },
          },
        ]),
      },
      technologySelection: {
        findMany: vi.fn().mockResolvedValue([
          { technology: { slug: "sql" } },
          { technology: { slug: "power-bi" } },
        ]),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new PortfolioService(prisma, audit);
    const intel = await service.getPerformanceIntelligence("u1");

    const sqlEntry = intel.technologyComparisons.find((t) => t.technologySlug === "sql");
    const biEntry = intel.technologyComparisons.find((t) => t.technologySlug === "power-bi");

    expect(sqlEntry?.demonstratedProficiency).toBe(86);
    expect(biEntry?.isPreferred).toBe(true);
    expect(biEntry?.demonstratedProficiency).toBe(0);
    expect(intel.readinessStatus).toBe("JOB_READY");
  });

  it("blocks public access to non-public portfolio entries", async () => {
    const prisma = {
      portfolioEntry: {
        findUnique: vi.fn().mockResolvedValue({ id: "pe_1", shareSlug: "priv", isPublic: false }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new PortfolioService(prisma, audit);
    await expect(service.getSharedEntry("priv")).rejects.toThrow(NotFoundException);
  });
});
