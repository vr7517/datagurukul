import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AttendMeetingRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { MeetingsService } from "./meetings.service";

@Controller("meetings")
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Get("project/:projectId")
  listByProject(@Param("projectId") projectId: string) {
    return this.meetingsService.listByProject(projectId);
  }

  @Post(":meetingId/attend")
  @UseGuards(AuthGuard)
  attend(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param("meetingId") meetingId: string,
    @Body() body: unknown,
  ) {
    const input = parseWithSchema(AttendMeetingRequestSchema, body);
    return this.meetingsService.attendMeeting(
      req.user.id,
      req.user.organizationId,
      meetingId,
      input.notes,
    );
  }
}
