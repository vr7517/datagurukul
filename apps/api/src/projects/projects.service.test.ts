import { BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { NotificationsService } from "../notifications/notifications.service";
import type { PrismaService } from "../prisma/prisma.service";
import { ProjectsService } from "./projects.service";

describe("ProjectsService", () => {
  it("blocks task completion when dependency is not DONE", async () => {
    const prisma = {
      task: {
        findUnique: vi.fn().mockResolvedValue({
          id: "t2",
          title: "Analyze AOV decline",
          status: "IN_PROGRESS",
          blockedBy: [{ dependsOnTask: { id: "t1", status: "IN_PROGRESS" } }],
        }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;
    const notifications = { notifyUser: vi.fn() } as unknown as NotificationsService;

    const service = new ProjectsService(prisma, audit, notifications);
    await expect(service.updateTaskStatus("u1", null, "t2", "DONE")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("allows task completion when all dependencies are DONE and notifies user", async () => {
    const prisma = {
      task: {
        findUnique: vi.fn().mockResolvedValue({
          id: "t2",
          title: "Analyze AOV decline",
          status: "IN_PROGRESS",
          blockedBy: [{ dependsOnTask: { id: "t1", status: "DONE" } }],
        }),
        update: vi.fn().mockResolvedValue({ id: "t2", status: "DONE" }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const notifications = {
      notifyUser: vi.fn().mockResolvedValue(undefined),
    } as unknown as NotificationsService;

    const service = new ProjectsService(prisma, audit, notifications);
    const updated = await service.updateTaskStatus("u1", "org1", "t2", "DONE");
    expect(updated.status).toBe("DONE");
    expect(notifications.notifyUser).toHaveBeenCalled();
  });
});
