import { createHmac } from "node:crypto";
import { Injectable, NotFoundException } from "@nestjs/common";
import type { CreateDatasetVersionRequest, DatasetPreviewQuery } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { validateApiEnv } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DataRoomService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listDatasets(companySlug: string) {
    const company = await this.prisma.virtualCompany.findUnique({ where: { slug: companySlug } });
    if (!company) {
      throw new NotFoundException(`Virtual company "${companySlug}" not found`);
    }

    return this.prisma.dataset.findMany({
      where: { companyId: company.id, isPublished: true },
      include: {
        versions: {
          orderBy: { versionNumber: "desc" },
          take: 1,
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async getDatasetDetails(companySlug: string, datasetSlug: string) {
    const company = await this.prisma.virtualCompany.findUnique({ where: { slug: companySlug } });
    if (!company) {
      throw new NotFoundException(`Virtual company "${companySlug}" not found`);
    }

    const dataset = await this.prisma.dataset.findUnique({
      where: { companyId_slug: { companyId: company.id, slug: datasetSlug } },
      include: {
        versions: { orderBy: { versionNumber: "desc" } },
      },
    });
    if (!dataset) {
      throw new NotFoundException(`Dataset "${datasetSlug}" not found`);
    }
    return dataset;
  }

  async previewDataset(
    userId: string,
    organizationId: string | null,
    companySlug: string,
    datasetSlug: string,
    query: DatasetPreviewQuery,
  ) {
    const dataset = await this.getDatasetDetails(companySlug, datasetSlug);
    const latest = dataset.versions[0];
    if (!latest) {
      return { columns: [], rows: [], totalRows: 0, versionNumber: 0 };
    }

    const allRows = Array.isArray(latest.sampleRows)
      ? (latest.sampleRows as Record<string, unknown>[])
      : [];

    const searchLower = query.search?.toLowerCase();
    const filtered = searchLower
      ? allRows.filter((row) =>
          Object.values(row).some((val) => String(val).toLowerCase().includes(searchLower)),
        )
      : allRows;

    const paged = filtered.slice(query.offset, query.offset + query.limit);

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "DATASET_PREVIEWED",
      resourceType: "Dataset",
      resourceId: dataset.id,
      metadata: { versionNumber: latest.versionNumber, limit: query.limit, offset: query.offset },
    });

    return {
      versionNumber: latest.versionNumber,
      format: latest.format,
      columns: latest.schemaColumns,
      rows: paged,
      totalRows: filtered.length,
    };
  }

  async issueSignedAccess(
    userId: string,
    organizationId: string | null,
    companySlug: string,
    datasetSlug: string,
  ) {
    const dataset = await this.getDatasetDetails(companySlug, datasetSlug);
    const latest = dataset.versions[0];
    if (!latest) {
      throw new NotFoundException("No dataset version available");
    }

    const env = validateApiEnv();
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const payload = `${latest.storageKey}:${userId}:${expiresAt}`;
    const signature = createHmac("sha256", env.JWT_SECRET).update(payload).digest("hex");

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "DATASET_SIGNED_URL_ISSUED",
      resourceType: "DatasetVersion",
      resourceId: latest.id,
      metadata: { storageKey: latest.storageKey, expiresAt },
    });

    return {
      storageKey: latest.storageKey,
      format: latest.format,
      checksumSha256: latest.checksumSha256,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
      signedToken: signature,
    };
  }

  async registerVersion(
    actorId: string,
    organizationId: string | null,
    companySlug: string,
    datasetSlug: string,
    input: CreateDatasetVersionRequest,
  ) {
    const dataset = await this.getDatasetDetails(companySlug, datasetSlug);
    const nextVersion = (dataset.versions[0]?.versionNumber ?? 0) + 1;

    const version = await this.prisma.datasetVersion.create({
      data: {
        datasetId: dataset.id,
        versionNumber: nextVersion,
        format: input.format,
        storageKey: input.storageKey,
        checksumSha256: input.checksumSha256,
        rowCount: input.rowCount,
        sizeBytes: input.sizeBytes,
        schemaColumns: input.schemaColumns,
      },
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "DATASET_VERSION_UPLOADED",
      resourceType: "DatasetVersion",
      resourceId: version.id,
      metadata: { versionNumber: nextVersion, format: input.format },
    });

    return version;
  }
}
