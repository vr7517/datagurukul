import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from "@nestjs/common";
import {
  AdminCreateCompanyRequestSchema,
  AdminCreateScenarioRequestSchema,
  AdminUpdateUserRoleRequestSchema,
  AdminUpsertRubricRequestSchema,
} from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { AdminService } from "./admin.service";

@Controller("admin")
@UseGuards(AuthGuard, RolesGuard)
@Roles("ORG_ADMIN", "PLATFORM_ADMIN")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("overview")
  getOverview() {
    return this.adminService.getOverview();
  }

  @Post("companies")
  createCompany(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(AdminCreateCompanyRequestSchema, body);
    return this.adminService.createCompany(req.user.id, req.user.organizationId, input);
  }

  @Post("scenarios")
  createScenario(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(AdminCreateScenarioRequestSchema, body);
    return this.adminService.createScenarioWithVersion(req.user.id, req.user.organizationId, input);
  }

  @Post("scenarios/:slug/versions/:versionNumber/publish")
  publishScenarioVersion(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("slug") slug: string,
    @Param("versionNumber", ParseIntPipe) versionNumber: number,
  ) {
    return this.adminService.publishScenarioVersion(
      req.user.id,
      req.user.organizationId,
      slug,
      versionNumber,
    );
  }

  @Post("rubrics")
  upsertRubric(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(AdminUpsertRubricRequestSchema, body);
    return this.adminService.upsertRubric(req.user.id, req.user.organizationId, input);
  }

  @Patch("users/:userId/role")
  @Roles("PLATFORM_ADMIN")
  updateUserRole(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("userId") userId: string,
    @Body() body: unknown,
  ) {
    const input = parseWithSchema(AdminUpdateUserRoleRequestSchema, body);
    return this.adminService.updateUserRole(req.user.id, req.user.organizationId, userId, input.role);
  }
}
