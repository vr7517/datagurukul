import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { StartSimulationRequestSchema, TriggerSimulationEventRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { SimulationsService } from "./simulations.service";

@Controller("simulations")
export class SimulationsController {
  constructor(private readonly simulationsService: SimulationsService) {}

  @Get("scenarios")
  listScenarios() {
    return this.simulationsService.listScenarios();
  }

  @Post("start")
  @UseGuards(AuthGuard)
  start(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(StartSimulationRequestSchema, body);
    return this.simulationsService.startSimulation(
      req.user.id,
      req.user.organizationId,
      input.scenarioSlug,
    );
  }

  @Get("my")
  @UseGuards(AuthGuard)
  getMySimulations(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.simulationsService.getMySimulations(req.user.id);
  }

  @Post(":instanceId/advance")
  @UseGuards(AuthGuard)
  advance(@Req() req: Request & { user: AuthenticatedUser }, @Param("instanceId") instanceId: string) {
    return this.simulationsService.advanceStage(req.user.id, req.user.organizationId, instanceId);
  }

  @Post(":instanceId/events")
  @UseGuards(AuthGuard)
  triggerEvent(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("instanceId") instanceId: string,
    @Body() body: unknown,
  ) {
    const input = parseWithSchema(TriggerSimulationEventRequestSchema, body);
    return this.simulationsService.triggerEvent(req.user.id, instanceId, input);
  }
}
