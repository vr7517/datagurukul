import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JoinCompanyTeamRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { CompaniesService } from "./companies.service";

@Controller("companies")
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  listCompanies() {
    return this.companiesService.listCompanies();
  }

  @Get("my/memberships")
  @UseGuards(AuthGuard)
  getMyMemberships(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.companiesService.getMyMemberships(req.user.id);
  }

  @Get(":slug")
  getCompany(@Param("slug") slug: string) {
    return this.companiesService.getCompanyBySlug(slug);
  }

  @Get(":slug/org-chart")
  getOrgChart(@Param("slug") slug: string) {
    return this.companiesService.getOrgChart(slug);
  }

  @Post("join")
  @UseGuards(AuthGuard)
  joinTeam(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(JoinCompanyTeamRequestSchema, body);
    return this.companiesService.joinTeam(req.user.id, req.user.organizationId, input);
  }
}
