import { ForbiddenException, Injectable } from "@nestjs/common";
import type { AiChatRequest } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { AI_PERSONA_SPECS } from "./personas.config";

@Injectable()
export class AiTeammatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listPersonas() {
    return Object.values(AI_PERSONA_SPECS).map(({ role, name, title, allowedTools }) => ({
      role,
      name,
      title,
      allowedTools,
    }));
  }

  async chat(userId: string, organizationId: string | null, input: AiChatRequest) {
    const spec = AI_PERSONA_SPECS[input.personaRole];

    if (input.requestedTool && !spec.allowedTools.includes(input.requestedTool)) {
      await this.audit.record({
        actorId: userId,
        organizationId,
        action: "AI_TOOL_DENIED",
        resourceType: "AiPersona",
        metadata: { personaRole: input.personaRole, requestedTool: input.requestedTool },
      });
      throw new ForbiddenException(
        `Tool "${input.requestedTool}" is not permitted for persona ${input.personaRole}`,
      );
    }

    const persona = await this.prisma.aiPersona.upsert({
      where: { role: input.personaRole },
      update: {},
      create: {
        role: spec.role,
        name: spec.name,
        title: spec.title,
        systemPrompt: spec.systemPrompt,
        allowedTools: spec.allowedTools,
      },
    });

    const session = await this.prisma.aiSession.create({
      data: {
        userId,
        personaId: persona.id,
        simulationId: input.simulationId ?? null,
      },
    });

    await this.prisma.aiMessage.create({
      data: { sessionId: session.id, sender: "USER", content: input.message },
    });

    if (input.requestedTool) {
      await this.prisma.aiToolCall.create({
        data: {
          sessionId: session.id,
          toolName: input.requestedTool,
          arguments: { simulationId: input.simulationId ?? null },
          status: "EXECUTED",
          result: { note: "Authorized read/hint tool executed within scenario permissions." },
        },
      });
    }

    const reply = `[${spec.name} · ${spec.title}] Regarding "${input.message.slice(0, 120)}": Check discount stacking vs. order volume in Nexora's orders and refunds tables, and document your evidence clearly before the executive readout.`;

    await this.prisma.aiMessage.create({
      data: { sessionId: session.id, sender: "ASSISTANT", content: reply },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "AI_TEAMMATE_CHAT",
      resourceType: "AiSession",
      resourceId: session.id,
      metadata: {
        personaRole: input.personaRole,
        requestedTool: input.requestedTool ?? null,
      },
    });

    return {
      sessionId: session.id,
      persona: { role: spec.role, name: spec.name, title: spec.title },
      reply,
      toolExecuted: input.requestedTool ?? null,
    };
  }
}
