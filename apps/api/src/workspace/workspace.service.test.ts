import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { WorkspaceService } from "./workspace.service";

describe("WorkspaceService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("selects technology and records audit event", async () => {
    const prisma = {
      technology: { findUnique: vi.fn().mockResolvedValue({ id: "tech_sql", slug: "sql" }) },
      technologySelection: {
        upsert: vi.fn().mockResolvedValue({ id: "sel_1", choiceMode: "RECOMMENDED_CHOICE" }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new WorkspaceService(prisma, audit);
    const sel = await service.selectTechnology("u1", "org1", {
      projectId: "p1",
      technologySlug: "sql",
      choiceMode: "RECOMMENDED_CHOICE",
    });

    expect(sel.id).toBe("sel_1");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "TECHNOLOGY_SELECTED" }),
    );
  });

  it("proxies execution to isolated Python service and persists run history", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "ok",
        durationMs: 12,
        columns: ["region"],
        rows: [{ region: "North" }],
        stdout: "Returned 1 row(s).",
        error: null,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const prisma = {
      codeExecutionRun: { create: vi.fn().mockResolvedValue({ id: "run_1" }) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new WorkspaceService(prisma, audit);
    const result = await service.executeCode("u1", "org1", {
      language: "SQL",
      code: "SELECT DISTINCT region FROM orders",
    });

    expect(result.status).toBe("ok");
    expect(result.rows).toHaveLength(1);
    expect(prisma.codeExecutionRun.create).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "WORKSPACE_CODE_EXECUTED" }),
    );
  });
});
