import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { DataRoomService } from "./data-room.service";

describe("DataRoomService", () => {
  const mockDataset = {
    id: "ds_orders",
    slug: "orders",
    name: "Orders",
    versions: [
      {
        id: "ver_1",
        versionNumber: 1,
        format: "CSV",
        storageKey: "nexora/orders/v1.csv",
        checksumSha256: "a".repeat(64),
        schemaColumns: [{ name: "order_id", dataType: "string", nullable: false, description: "ID" }],
        sampleRows: [
          { order_id: "ORD-1001", region: "North", net_amount: 400 },
          { order_id: "ORD-1002", region: "West", net_amount: 135 },
        ],
      },
    ],
  };

  it("filters dataset preview rows and records audit event", async () => {
    const prisma = {
      virtualCompany: { findUnique: vi.fn().mockResolvedValue({ id: "c1", slug: "nexora-commerce" }) },
      dataset: { findUnique: vi.fn().mockResolvedValue(mockDataset) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new DataRoomService(prisma, audit);
    const preview = await service.previewDataset("u1", "org1", "nexora-commerce", "orders", {
      limit: 10,
      offset: 0,
      search: "West",
    });

    expect(preview.totalRows).toBe(1);
    expect(preview.rows[0]?.order_id).toBe("ORD-1002");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DATASET_PREVIEWED" }),
    );
  });

  it("issues expiring signed access token and records audit event", async () => {
    const prisma = {
      virtualCompany: { findUnique: vi.fn().mockResolvedValue({ id: "c1", slug: "nexora-commerce" }) },
      dataset: { findUnique: vi.fn().mockResolvedValue(mockDataset) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new DataRoomService(prisma, audit);
    const signed = await service.issueSignedAccess("u1", "org1", "nexora-commerce", "orders");

    expect(signed.storageKey).toBe("nexora/orders/v1.csv");
    expect(signed.signedToken).toHaveLength(64);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DATASET_SIGNED_URL_ISSUED" }),
    );
  });
});
