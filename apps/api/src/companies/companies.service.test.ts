import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { buildOrgTree, CompaniesService } from "./companies.service";

describe("CompaniesService", () => {
  it("builds hierarchical org chart tree", () => {
    const tree = buildOrgTree([
      {
        id: "vp",
        name: "Meera Nair",
        title: "VP of Growth",
        roleType: "STAKEHOLDER",
        teamId: null,
        reportsToId: null,
      },
      {
        id: "mgr",
        name: "Rohan Verma",
        title: "Analytics Manager",
        roleType: "MANAGER",
        teamId: "t1",
        reportsToId: "vp",
      },
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0]?.directReports[0]?.name).toBe("Rohan Verma");
  });

  it("joins Nexora Commerce team and records audit event", async () => {
    const prisma = {
      virtualCompany: {
        findUnique: vi.fn().mockResolvedValue({ id: "comp_1", slug: "nexora-commerce" }),
      },
      virtualTeam: {
        findUnique: vi.fn().mockResolvedValue({ id: "team_1", slug: "commercial-analytics" }),
      },
      teamMembership: {
        upsert: vi.fn().mockResolvedValue({
          id: "mem_1",
          virtualRole: "Data Analyst",
          permissionLevel: "MEMBER",
        }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new CompaniesService(prisma, audit);
    const membership = await service.joinTeam("u_1", "org_1", {
      companySlug: "nexora-commerce",
      teamSlug: "commercial-analytics",
    });

    expect(membership.id).toBe("mem_1");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "VIRTUAL_TEAM_JOINED" }),
    );
  });

  it("throws NotFoundException when team does not exist", async () => {
    const prisma = {
      virtualCompany: {
        findUnique: vi.fn().mockResolvedValue({ id: "comp_1", slug: "nexora-commerce" }),
      },
      virtualTeam: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new CompaniesService(prisma, audit);
    await expect(
      service.joinTeam("u_1", null, {
        companySlug: "nexora-commerce",
        teamSlug: "missing-team",
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
