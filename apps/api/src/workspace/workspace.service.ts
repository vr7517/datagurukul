import { Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import type {
  ExecuteCodeRequest,
  ExecuteCodeResponse,
  SelectTechnologyRequest,
} from "@datagurukul/contracts";
import { ExecuteCodeResponseSchema } from "@datagurukul/contracts";
import { Prisma } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listTechnologies() {
    return this.prisma.technology.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
  }

  async selectTechnology(
    userId: string,
    organizationId: string | null,
    input: SelectTechnologyRequest,
  ) {
    const technology = await this.prisma.technology.findUnique({
      where: { slug: input.technologySlug },
    });
    if (!technology) {
      throw new NotFoundException(`Technology "${input.technologySlug}" not found`);
    }

    const selection = await this.prisma.technologySelection.upsert({
      where: {
        userId_projectId_technologyId: {
          userId,
          projectId: input.projectId,
          technologyId: technology.id,
        },
      },
      update: { choiceMode: input.choiceMode },
      create: {
        userId,
        projectId: input.projectId,
        technologyId: technology.id,
        choiceMode: input.choiceMode,
      },
      include: { technology: true },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "TECHNOLOGY_SELECTED",
      resourceType: "TechnologySelection",
      resourceId: selection.id,
      metadata: { slug: technology.slug, choiceMode: input.choiceMode },
    });

    return selection;
  }

  async executeCode(
    userId: string,
    organizationId: string | null,
    input: ExecuteCodeRequest,
  ): Promise<ExecuteCodeResponse> {
    const executionUrl = process.env.EXECUTION_SERVICE_URL ?? "http://localhost:8000";

    let rawResult: unknown;
    try {
      const response = await fetch(`${executionUrl}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: input.language, code: input.code }),
      });
      if (!response.ok) {
        throw new ServiceUnavailableException(`Execution service returned ${response.status}`);
      }
      rawResult = await response.json();
    } catch (err) {
      if (err instanceof ServiceUnavailableException) throw err;
      throw new ServiceUnavailableException("Isolated execution service is unavailable");
    }

    const parsed = ExecuteCodeResponseSchema.parse(rawResult);

    await this.prisma.codeExecutionRun.create({
      data: {
        userId,
        projectId: input.projectId ?? null,
        language: input.language,
        code: input.code,
        status: parsed.status,
        durationMs: parsed.durationMs,
        rowCount: parsed.rows.length,
        outputJson: { columns: parsed.columns, rows: parsed.rows.slice(0, 50) } as Prisma.InputJsonValue,
        errorMessage: parsed.error,
      },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "WORKSPACE_CODE_EXECUTED",
      resourceType: "CodeExecutionRun",
      metadata: { language: input.language, status: parsed.status, durationMs: parsed.durationMs },
    });

    return parsed;
  }

  async getExecutionHistory(userId: string) {
    return this.prisma.codeExecutionRun.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }
}
