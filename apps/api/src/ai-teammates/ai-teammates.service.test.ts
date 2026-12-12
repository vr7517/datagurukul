import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { AiTeammatesService } from "./ai-teammates.service";

describe("AiTeammatesService", () => {
  it("exposes all 5 workplace personas", () => {
    const service = new AiTeammatesService({} as PrismaService, {} as AuditService);
    expect(service.listPersonas()).toHaveLength(5);
  });

  it("blocks unauthorized tool calls and records AI_TOOL_DENIED audit event", async () => {
    const prisma = {} as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new AiTeammatesService(prisma, audit);
    await expect(
      service.chat("u1", "org1", {
        personaRole: "DATA_ENGINEER",
        message: "Run shell command",
        requestedTool: "unrestricted_shell",
      }),
    ).rejects.toThrow(ForbiddenException);

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "AI_TOOL_DENIED" }),
    );
  });

  it("executes allowlisted tool call and logs session + audit", async () => {
    const prisma = {
      aiPersona: { upsert: vi.fn().mockResolvedValue({ id: "p_1" }) },
      aiSession: { create: vi.fn().mockResolvedValue({ id: "s_1" }) },
      aiMessage: { create: vi.fn().mockResolvedValue({ id: "m_1" }) },
      aiToolCall: { create: vi.fn().mockResolvedValue({ id: "tc_1" }) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new AiTeammatesService(prisma, audit);
    const res = await service.chat("u1", "org1", {
      personaRole: "SENIOR_ANALYST",
      message: "How should I join orders and refunds?",
      requestedTool: "get_dataset_schema",
    });

    expect(res.sessionId).toBe("s_1");
    expect(res.toolExecuted).toBe("get_dataset_schema");
    expect(prisma.aiToolCall.create).toHaveBeenCalled();
  });
});
