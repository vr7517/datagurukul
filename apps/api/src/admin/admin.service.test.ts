import { BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { AdminService } from "./admin.service";

describe("AdminService", () => {
  it("rejects rubrics whose weights do not sum to 100", async () => {
    const service = new AdminService({} as PrismaService, {} as AuditService);
    await expect(
      service.upsertRubric("admin_1", null, {
        slug: "bad-rubric",
        title: "Bad Rubric",
        technicalWeight: 50,
        businessWeight: 50,
        outputWeight: 20,
        problemSolvingWeight: 10,
        communicationWeight: 10,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it("publishes target scenario version atomically for rollback/release", async () => {
    const prisma = {
      scenario: { findUnique: vi.fn().mockResolvedValue({ id: "sc_1", slug: "nexora-revenue-decline" }) },
      scenarioVersion: {
        findUnique: vi.fn().mockResolvedValue({ id: "sv_1", versionNumber: 1 }),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
        update: vi.fn().mockResolvedValue({ id: "sv_1", isPublished: true }),
      },
      $transaction: vi.fn().mockResolvedValue([{ count: 2 }, { id: "sv_1", isPublished: true }]),
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new AdminService(prisma, audit);
    const res = await service.publishScenarioVersion("admin_1", null, "nexora-revenue-decline", 1);

    expect(res.publishedVersion).toBe(1);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "ADMIN_SCENARIO_VERSION_PUBLISHED" }),
    );
  });
});
