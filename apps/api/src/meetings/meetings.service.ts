import { Injectable, NotFoundException } from "@nestjs/common";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class MeetingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async listByProject(projectId: string) {
    return this.prisma.meeting.findMany({
      where: { projectId },
      include: { attendances: true },
      orderBy: { scheduledAt: "asc" },
    });
  }

  async attendMeeting(
    userId: string,
    organizationId: string | null,
    meetingId: string,
    notes?: string,
  ) {
    const meeting = await this.prisma.meeting.findUnique({ where: { id: meetingId } });
    if (!meeting) {
      throw new NotFoundException(`Meeting "${meetingId}" not found`);
    }

    const attendance = await this.prisma.meetingAttendance.upsert({
      where: { meetingId_userId: { meetingId, userId } },
      update: { notes: notes ?? undefined },
      create: { meetingId, userId, notes: notes ?? null },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "MEETING_ATTENDED",
      resourceType: "Meeting",
      resourceId: meetingId,
    });

    await this.notifications.notifyUser(
      userId,
      "Meeting Notes Saved",
      `Attendance recorded for "${meeting.title}".`,
      "MEETING",
    );

    return attendance;
  }
}
