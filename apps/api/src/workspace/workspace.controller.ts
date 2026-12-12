import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { ExecuteCodeRequestSchema, SelectTechnologyRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { WorkspaceService } from "./workspace.service";

@Controller("workspace")
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Get("technologies")
  listTechnologies() {
    return this.workspaceService.listTechnologies();
  }

  @Post("technologies/select")
  @UseGuards(AuthGuard)
  selectTechnology(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(SelectTechnologyRequestSchema, body);
    return this.workspaceService.selectTechnology(req.user.id, req.user.organizationId, input);
  }

  @Post("execute")
  @UseGuards(AuthGuard)
  executeCode(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(ExecuteCodeRequestSchema, body);
    return this.workspaceService.executeCode(req.user.id, req.user.organizationId, input);
  }

  @Get("history")
  @UseGuards(AuthGuard)
  getHistory(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.workspaceService.getExecutionHistory(req.user.id);
  }
}
