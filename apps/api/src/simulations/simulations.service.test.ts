import { ConflictException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { NotificationsService } from "../notifications/notifications.service";
import type { PrismaService } from "../prisma/prisma.service";
import { SimulationsService } from "./simulations.service";

describe("SimulationsService", () => {
  it("rejects mutation of a locked scenario version", async () => {
    const prisma = {
      scenarioVersion: {
        findUnique: vi.fn().mockResolvedValue({ id: "sv_1", isLocked: true }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;
    const notifications = { notifyUser: vi.fn() } as unknown as NotificationsService;

    const service = new SimulationsService(prisma, audit, notifications);
    await expect(service.assertVersionMutable("sv_1")).rejects.toThrow(ConflictException);
  });

  it("advances stage and injects controlled unexpected requirement", async () => {
    const prisma = {
      simulationInstance: {
        findUnique: vi.fn().mockResolvedValue({
          id: "sim_1",
          userId: "u1",
          currentStageIndex: 0,
          scenarioVersion: {
            stages: ["Onboarding", "Unexpected Requirement", "Presentation"],
            unexpectedRequirements: [
              {
                id: "ur-1",
                triggerAtStage: 1,
                title: "CFO Urgent Request",
                description: "Quantify refund-adjusted margin",
              },
            ],
          },
        }),
        update: vi.fn().mockResolvedValue({
          id: "sim_1",
          currentStageIndex: 1,
          progressPercent: 67,
          status: "ACTIVE",
        }),
      },
      simulationEvent: { create: vi.fn().mockResolvedValue({ id: "ev_1" }) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const notifications = {
      notifyUser: vi.fn().mockResolvedValue(undefined),
    } as unknown as NotificationsService;

    const service = new SimulationsService(prisma, audit, notifications);
    const res = await service.advanceStage("u1", "org1", "sim_1");

    expect(res.instance.progressPercent).toBe(67);
    expect(res.triggeredRequirement?.id).toBe("ur-1");
    expect(notifications.notifyUser).toHaveBeenCalled();
  });
});
