import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import {
  EnrollCareerRequestSchema,
  SubmitAssessmentRequestSchema,
  UpdatePathwayProgressRequestSchema,
} from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { CareersService } from "./careers.service";

@Controller("careers")
export class CareersController {
  constructor(private readonly careersService: CareersService) {}

  @Get("streams")
  listStreams() {
    return this.careersService.listStreams();
  }

  @Get("streams/:slug")
  getStream(@Param("slug") slug: string) {
    return this.careersService.getStreamBySlug(slug);
  }

  @Get("streams/:slug/assessment")
  getAssessmentQuestions(@Param("slug") slug: string) {
    return { questions: this.careersService.getAssessmentQuestions(slug) };
  }

  @Post("enroll")
  @UseGuards(AuthGuard)
  enroll(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(EnrollCareerRequestSchema, body);
    return this.careersService.enrollUser(req.user.id, req.user.organizationId, input.careerStreamSlug);
  }

  @Post("assessment")
  @UseGuards(AuthGuard)
  submitAssessment(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(SubmitAssessmentRequestSchema, body);
    return this.careersService.submitAssessment(req.user.id, req.user.organizationId, input);
  }

  @Get("my-pathways")
  @UseGuards(AuthGuard)
  getMyPathways(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.careersService.getMyPathways(req.user.id);
  }

  @Post("progress")
  @UseGuards(AuthGuard)
  completeStep(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(UpdatePathwayProgressRequestSchema, body);
    return this.careersService.completeStep(req.user.id, input);
  }
}
