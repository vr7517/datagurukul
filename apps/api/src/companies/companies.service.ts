import { Injectable, NotFoundException } from "@nestjs/common";
import type { JoinCompanyTeamRequest } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

export interface OrgChartNode {
  id: string;
  name: string;
  title: string;
  roleType: string;
  teamId: string | null;
  directReports: OrgChartNode[];
}

export function buildOrgTree(
  teammates: {
    id: string;
    name: string;
    title: string;
    roleType: string;
    teamId: string | null;
    reportsToId: string | null;
  }[],
): OrgChartNode[] {
  const nodeMap = new Map<string, OrgChartNode>();
  for (const t of teammates) {
    nodeMap.set(t.id, {
      id: t.id,
      name: t.name,
      title: t.title,
      roleType: t.roleType,
      teamId: t.teamId,
      directReports: [],
    });
  }

  const roots: OrgChartNode[] = [];
  for (const t of teammates) {
    const node = nodeMap.get(t.id)!;
    if (t.reportsToId && nodeMap.has(t.reportsToId)) {
      nodeMap.get(t.reportsToId)!.directReports.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listCompanies() {
    return this.prisma.virtualCompany.findMany({
      where: { isPublished: true },
      include: {
        teams: true,
        teammates: true,
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async getCompanyBySlug(slug: string) {
    const company = await this.prisma.virtualCompany.findUnique({
      where: { slug },
      include: {
        teams: true,
        teammates: true,
      },
    });
    if (!company) {
      throw new NotFoundException(`Virtual company "${slug}" not found`);
    }
    return company;
  }

  async getOrgChart(slug: string) {
    const company = await this.getCompanyBySlug(slug);
    return {
      companySlug: company.slug,
      companyName: company.name,
      orgTree: buildOrgTree(company.teammates),
    };
  }

  async joinTeam(
    userId: string,
    organizationId: string | null,
    input: JoinCompanyTeamRequest,
  ) {
    const company = await this.prisma.virtualCompany.findUnique({
      where: { slug: input.companySlug },
    });
    if (!company) {
      throw new NotFoundException(`Virtual company "${input.companySlug}" not found`);
    }

    const team = await this.prisma.virtualTeam.findUnique({
      where: { companyId_slug: { companyId: company.id, slug: input.teamSlug } },
    });
    if (!team) {
      throw new NotFoundException(
        `Team "${input.teamSlug}" not found in "${input.companySlug}"`,
      );
    }

    const membership = await this.prisma.teamMembership.upsert({
      where: { userId_companyId: { userId, companyId: company.id } },
      update: { teamId: team.id },
      create: {
        userId,
        companyId: company.id,
        teamId: team.id,
        virtualRole: "Data Analyst",
        permissionLevel: "MEMBER",
      },
      include: { company: true, team: true },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "VIRTUAL_TEAM_JOINED",
      resourceType: "TeamMembership",
      resourceId: membership.id,
      metadata: { companySlug: company.slug, teamSlug: team.slug },
    });

    return membership;
  }

  async getMyMemberships(userId: string) {
    return this.prisma.teamMembership.findMany({
      where: { userId },
      include: { company: true, team: true },
      orderBy: { joinedAt: "desc" },
    });
  }
}
