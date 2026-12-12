import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { TriggerSimulationEventRequest } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

export interface UnexpectedRequirementSpec {
  id: string;
  triggerAtStage: number;
  title: string;
  description: string;
}

@Injectable()
export class SimulationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async listScenarios() {
    return this.prisma.scenario.findMany({
      include: {
        versions: {
          where: { isPublished: true },
          orderBy: { versionNumber: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async startSimulation(userId: string, organizationId: string | null, scenarioSlug: string) {
    const scenario = await this.prisma.scenario.findUnique({
      where: { slug: scenarioSlug },
      include: {
        versions: {
          where: { isPublished: true },
          orderBy: { versionNumber: "desc" },
          take: 1,
        },
      },
    });
    const latestVersion = scenario?.versions[0];
    if (!scenario || !latestVersion) {
      throw new NotFoundException(`Published scenario "${scenarioSlug}" not found`);
    }

    const [instance] = await this.prisma.$transaction([
      this.prisma.simulationInstance.create({
        data: {
          userId,
          scenarioVersionId: latestVersion.id,
          status: "ACTIVE",
          currentStageIndex: 0,
          progressPercent: 0,
        },
        include: { scenarioVersion: { include: { scenario: true } }, events: true },
      }),
      this.prisma.scenarioVersion.update({
        where: { id: latestVersion.id },
        data: { isLocked: true },
      }),
    ]);

    await this.prisma.simulationEvent.create({
      data: {
        instanceId: instance.id,
        eventType: "SIMULATION_STARTED",
        title: `Started ${scenario.title} (v${latestVersion.versionNumber})`,
      },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "SIMULATION_STARTED",
      resourceType: "SimulationInstance",
      resourceId: instance.id,
      metadata: { scenarioSlug, versionNumber: latestVersion.versionNumber },
    });

    return instance;
  }

  async getMySimulations(userId: string) {
    return this.prisma.simulationInstance.findMany({
      where: { userId },
      include: {
        scenarioVersion: { include: { scenario: true } },
        events: { orderBy: { occurredAt: "desc" }, take: 20 },
      },
      orderBy: { startedAt: "desc" },
    });
  }

  async advanceStage(userId: string, organizationId: string | null, instanceId: string) {
    const instance = await this.prisma.simulationInstance.findUnique({
      where: { id: instanceId },
      include: { scenarioVersion: true },
    });
    if (!instance) {
      throw new NotFoundException(`Simulation "${instanceId}" not found`);
    }
    if (instance.userId !== userId) {
      throw new ForbiddenException("Cannot advance another user's simulation");
    }

    const totalStages = Math.max(instance.scenarioVersion.stages.length, 1);
    const nextIndex = Math.min(instance.currentStageIndex + 1, totalStages - 1);
    const progressPercent = Math.round(((nextIndex + 1) / totalStages) * 100);
    const isCompleted = nextIndex === totalStages - 1 && progressPercent === 100;

    const updated = await this.prisma.simulationInstance.update({
      where: { id: instanceId },
      data: {
        currentStageIndex: nextIndex,
        progressPercent,
        status: isCompleted ? "COMPLETED" : "ACTIVE",
        completedAt: isCompleted ? new Date() : null,
      },
    });

    const stageName = instance.scenarioVersion.stages[nextIndex] ?? `Stage ${nextIndex + 1}`;
    await this.prisma.simulationEvent.create({
      data: {
        instanceId,
        eventType: "STAGE_ADVANCED",
        title: `Advanced to ${stageName}`,
      },
    });

    const unexpectedList = Array.isArray(instance.scenarioVersion.unexpectedRequirements)
      ? (instance.scenarioVersion.unexpectedRequirements as unknown as UnexpectedRequirementSpec[])
      : [];
    const triggered = unexpectedList.find((req) => req.triggerAtStage === nextIndex);

    if (triggered) {
      await this.prisma.simulationEvent.create({
        data: {
          instanceId,
          eventType: "UNEXPECTED_REQUIREMENT",
          title: triggered.title,
          payload: { description: triggered.description },
        },
      });
      await this.notifications.notifyUser(
        userId,
        "Unexpected Business Requirement",
        triggered.title,
        "SIMULATION",
      );
    }

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "SIMULATION_STAGE_ADVANCED",
      resourceType: "SimulationInstance",
      resourceId: instanceId,
      metadata: { nextIndex, progressPercent },
    });

    return { instance: updated, triggeredRequirement: triggered ?? null };
  }

  async triggerEvent(
    userId: string,
    instanceId: string,
    input: TriggerSimulationEventRequest,
  ) {
    const instance = await this.prisma.simulationInstance.findUnique({ where: { id: instanceId } });
    if (!instance) {
      throw new NotFoundException(`Simulation "${instanceId}" not found`);
    }
    if (instance.userId !== userId) {
      throw new ForbiddenException("Cannot modify another user's simulation");
    }

    return this.prisma.simulationEvent.create({
      data: {
        instanceId,
        eventType: input.eventType,
        title: input.title,
        payload: (input.payload ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      },
    });
  }

  async assertVersionMutable(scenarioVersionId: string): Promise<void> {
    const version = await this.prisma.scenarioVersion.findUnique({
      where: { id: scenarioVersionId },
    });
    if (!version) {
      throw new NotFoundException("Scenario version not found");
    }
    if (version.isLocked) {
      throw new ConflictException(
        "Scenario version is immutable after learners have started simulations",
      );
    }
  }
}
