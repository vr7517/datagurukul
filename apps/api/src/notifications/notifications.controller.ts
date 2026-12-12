import { Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { NotificationsService } from "./notifications.service";

@Controller("notifications")
@UseGuards(AuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.notificationsService.listForUser(req.user.id);
  }

  @Post(":id/read")
  markRead(@Req() req: Request & { user: AuthenticatedUser }, @Param("id") id: string) {
    return this.notificationsService.markRead(req.user.id, id);
  }
}
