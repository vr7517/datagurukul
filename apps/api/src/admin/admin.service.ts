import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type {
  AdminCreateCompanyRequest,
  AdminCreateScenarioRequest,
  AdminUpsertRubricRequest,
  UserRole,
} from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getOverview() {
    const [users, companies, scenarios, evaluations, recentAuditLogs] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.virtualCompany.count(),
      this.prisma.scenario.count(),
      this.prisma.evaluationRun.count(),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    ]);

    return { users, companies, scenarios, evaluations, recentAuditLogs };
  }

  async createCompany(actorId: string, organizationId: string | null, input: AdminCreateCompanyRequest) {
    const company = await this.prisma.virtualCompany.upsert({
      where: { slug: input.slug },
      update: { name: input.name, industry: input.industry, summary: input.summary },
      create: {
        slug: input.slug,
        name: input.name,
        industry: input.industry,
        summary: input.summary,
      },
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "ADMIN_COMPANY_UPSERTED",
      resourceType: "VirtualCompany",
      resourceId: company.id,
    });

    return company;
  }

  async createScenarioWithVersion(
    actorId: string,
    organizationId: string | null,
    input: AdminCreateScenarioRequest,
  ) {
    const scenario = await this.prisma.scenario.upsert({
      where: { slug: input.slug },
      update: { title: input.title, description: input.description },
      create: {
        slug: input.slug,
        title: input.title,
        companySlug: input.companySlug,
        careerSlug: input.careerSlug,
        description: input.description,
      },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    });

    const nextVersion = (scenario.versions[0]?.versionNumber ?? 0) + 1;
    const version = await this.prisma.scenarioVersion.create({
      data: {
        scenarioId: scenario.id,
        versionNumber: nextVersion,
        stages: input.stages,
        unexpectedRequirements: [],
        isPublished: false,
      },
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "ADMIN_SCENARIO_VERSION_CREATED",
      resourceType: "ScenarioVersion",
      resourceId: version.id,
      metadata: { scenarioSlug: input.slug, versionNumber: nextVersion },
    });

    return { scenario, version };
  }

  async publishScenarioVersion(
    actorId: string,
    organizationId: string | null,
    scenarioSlug: string,
    versionNumber: number,
  ) {
    const scenario = await this.prisma.scenario.findUnique({ where: { slug: scenarioSlug } });
    if (!scenario) {
      throw new NotFoundException(`Scenario "${scenarioSlug}" not found`);
    }

    const target = await this.prisma.scenarioVersion.findUnique({
      where: { scenarioId_versionNumber: { scenarioId: scenario.id, versionNumber } },
    });
    if (!target) {
      throw new NotFoundException(`Version ${versionNumber} not found for "${scenarioSlug}"`);
    }

    await this.prisma.$transaction([
      this.prisma.scenarioVersion.updateMany({
        where: { scenarioId: scenario.id },
        data: { isPublished: false },
      }),
      this.prisma.scenarioVersion.update({
        where: { id: target.id },
        data: { isPublished: true },
      }),
    ]);

    await this.audit.record({
      actorId,
      organizationId,
      action: "ADMIN_SCENARIO_VERSION_PUBLISHED",
      resourceType: "ScenarioVersion",
      resourceId: target.id,
      metadata: { scenarioSlug, versionNumber },
    });

    return { scenarioSlug, publishedVersion: versionNumber };
  }

  async upsertRubric(actorId: string, organizationId: string | null, input: AdminUpsertRubricRequest) {
    const totalWeight =
      input.technicalWeight +
      input.businessWeight +
      input.outputWeight +
      input.problemSolvingWeight +
      input.communicationWeight;
    if (totalWeight !== 100) {
      throw new BadRequestException("Rubric weights must sum to exactly 100");
    }

    const rubric = await this.prisma.rubric.upsert({
      where: { slug: input.slug },
      update: {
        title: input.title,
        technicalWeight: input.technicalWeight,
        businessWeight: input.businessWeight,
        outputWeight: input.outputWeight,
        problemSolvingWeight: input.problemSolvingWeight,
        communicationWeight: input.communicationWeight,
      },
      create: input,
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "ADMIN_RUBRIC_UPSERTED",
      resourceType: "Rubric",
      resourceId: rubric.id,
    });

    return rubric;
  }

  async updateUserRole(actorId: string, organizationId: string | null, userId: string, role: UserRole) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true },
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "ADMIN_USER_ROLE_UPDATED",
      resourceType: "User",
      resourceId: userId,
      metadata: { role },
    });

    return updated;
  }
}
