import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { SubmitDeliverableRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { EvaluationsService } from "./evaluations.service";

@Controller("evaluations")
@UseGuards(AuthGuard)
export class EvaluationsController {
  constructor(private readonly evaluationsService: EvaluationsService) {}

  @Post("submit")
  submit(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(SubmitDeliverableRequestSchema, body);
    return this.evaluationsService.submitAndEvaluate(
      req.user.id,
      req.user.organizationId,
      input,
    );
  }

  @Get("my")
  getMyEvaluations(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.evaluationsService.getMyEvaluations(req.user.id);
  }
}
