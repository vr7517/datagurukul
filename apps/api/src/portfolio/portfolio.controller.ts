import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PublishPortfolioEntryRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { PortfolioService } from "./portfolio.service";

@Controller("portfolio")
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get("intelligence")
  @UseGuards(AuthGuard)
  getIntelligence(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.portfolioService.getPerformanceIntelligence(req.user.id);
  }

  @Post("report-card/:careerSlug")
  @UseGuards(AuthGuard)
  generateReportCard(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("careerSlug") careerSlug: string,
  ) {
    return this.portfolioService.generateReportCard(req.user.id, careerSlug);
  }

  @Get("my")
  @UseGuards(AuthGuard)
  getMyPortfolio(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.portfolioService.getMyPortfolio(req.user.id);
  }

  @Post("entries")
  @UseGuards(AuthGuard)
  publishEntry(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(PublishPortfolioEntryRequestSchema, body);
    return this.portfolioService.publishPortfolioEntry(
      req.user.id,
      req.user.organizationId,
      input,
    );
  }

  @Get("shared/:shareSlug")
  getShared(@Param("shareSlug") shareSlug: string) {
    return this.portfolioService.getSharedEntry(shareSlug);
  }
}
