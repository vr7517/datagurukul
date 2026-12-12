import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { TaskStatus } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async listByCompany(companySlug: string) {
    const company = await this.prisma.virtualCompany.findUnique({ where: { slug: companySlug } });
    if (!company) {
      throw new NotFoundException(`Virtual company "${companySlug}" not found`);
    }

    return this.prisma.project.findMany({
      where: { companyId: company.id },
      include: {
        tasks: {
          include: { blockedBy: { include: { dependsOnTask: true } } },
          orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
        },
        meetings: { orderBy: { scheduledAt: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async updateTaskStatus(
    userId: string,
    organizationId: string | null,
    taskId: string,
    nextStatus: TaskStatus,
  ) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        blockedBy: { include: { dependsOnTask: true } },
      },
    });
    if (!task) {
      throw new NotFoundException(`Task "${taskId}" not found`);
    }

    if (nextStatus === "IN_REVIEW" || nextStatus === "DONE") {
      const unfinishedDeps = task.blockedBy.filter((dep) => dep.dependsOnTask.status !== "DONE");
      if (unfinishedDeps.length > 0) {
        throw new BadRequestException(
          `Task cannot move to ${nextStatus} while ${unfinishedDeps.length} dependency task(s) remain incomplete`,
        );
      }
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: { status: nextStatus },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "TASK_STATUS_UPDATED",
      resourceType: "Task",
      resourceId: taskId,
      metadata: { from: task.status, to: nextStatus },
    });

    await this.notifications.notifyUser(
      userId,
      "Task Updated",
      `"${task.title}" moved to ${nextStatus}.`,
      "TASK",
    );

    return updated;
  }
}
