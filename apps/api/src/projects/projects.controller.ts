import { Body, Controller, Get, Param, Patch, Req, UseGuards } from "@nestjs/common";
import { UpdateTaskStatusRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { ProjectsService } from "./projects.service";

@Controller("projects")
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get("company/:companySlug")
  listByCompany(@Param("companySlug") companySlug: string) {
    return this.projectsService.listByCompany(companySlug);
  }

  @Patch("tasks/:taskId/status")
  @UseGuards(AuthGuard)
  updateTaskStatus(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("taskId") taskId: string,
    @Body() body: unknown,
  ) {
    const input = parseWithSchema(UpdateTaskStatusRequestSchema, body);
    return this.projectsService.updateTaskStatus(
      req.user.id,
      req.user.organizationId,
      taskId,
      input.status,
    );
  }
}
