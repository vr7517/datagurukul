import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { CreateDatasetVersionRequestSchema, DatasetPreviewQuerySchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { DataRoomService } from "./data-room.service";

@Controller("data-room")
@UseGuards(AuthGuard, RolesGuard)
export class DataRoomController {
  constructor(private readonly dataRoomService: DataRoomService) {}

  @Get(":companySlug/datasets")
  listDatasets(@Param("companySlug") companySlug: string) {
    return this.dataRoomService.listDatasets(companySlug);
  }

  @Get(":companySlug/datasets/:datasetSlug")
  getDetails(
    @Param("companySlug") companySlug: string,
    @Param("datasetSlug") datasetSlug: string,
  ) {
    return this.dataRoomService.getDatasetDetails(companySlug, datasetSlug);
  }

  @Get(":companySlug/datasets/:datasetSlug/preview")
  preview(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("companySlug") companySlug: string,
    @Param("datasetSlug") datasetSlug: string,
    @Query() rawQuery: unknown,
  ) {
    const query = parseWithSchema(DatasetPreviewQuerySchema, rawQuery);
    return this.dataRoomService.previewDataset(
      req.user.id,
      req.user.organizationId,
      companySlug,
      datasetSlug,
      query,
    );
  }

  @Post(":companySlug/datasets/:datasetSlug/signed-url")
  issueSignedUrl(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("companySlug") companySlug: string,
    @Param("datasetSlug") datasetSlug: string,
  ) {
    return this.dataRoomService.issueSignedAccess(
      req.user.id,
      req.user.organizationId,
      companySlug,
      datasetSlug,
    );
  }

  @Post(":companySlug/datasets/:datasetSlug/versions")
  @Roles("ORG_ADMIN", "PLATFORM_ADMIN")
  registerVersion(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("companySlug") companySlug: string,
    @Param("datasetSlug") datasetSlug: string,
    @Body() body: unknown,
  ) {
    const input = parseWithSchema(CreateDatasetVersionRequestSchema, body);
    return this.dataRoomService.registerVersion(
      req.user.id,
      req.user.organizationId,
      companySlug,
      datasetSlug,
      input,
    );
  }
}
