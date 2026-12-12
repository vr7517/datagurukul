import { Body, Controller, Get, NotFoundException, Param, Patch, Req, UseGuards } from "@nestjs/common";
import { UpdateProfileRequestSchema } from "@datagurukul/contracts";
import type { Request } from "express";
import { AuditService } from "../audit/audit.service";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { TenantGuard } from "../auth/tenant.guard";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { PrismaService } from "../prisma/prisma.service";

@Controller("users")
@UseGuards(AuthGuard, RolesGuard, TenantGuard)
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get("profile")
  async getProfile(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      emailVerified: Boolean(user.emailVerifiedAt),
      createdAt: user.createdAt.toISOString(),
    };
  }

  @Patch("profile")
  async updateProfile(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(UpdateProfileRequestSchema, body);
    const updated = await this.prisma.user.update({
      where: { id: req.user.id },
      data: { fullName: input.fullName },
    });

    await this.audit.record({
      actorId: req.user.id,
      organizationId: req.user.organizationId,
      action: "USER_PROFILE_UPDATED",
      resourceType: "User",
      resourceId: req.user.id,
    });

    return {
      id: updated.id,
      email: updated.email,
      fullName: updated.fullName,
      role: updated.role,
      organizationId: updated.organizationId,
      emailVerified: Boolean(updated.emailVerifiedAt),
      createdAt: updated.createdAt.toISOString(),
    };
  }

  @Get("org/:organizationId/members")
  @Roles("ORG_ADMIN", "PLATFORM_ADMIN")
  async listOrganizationMembers(@Param("organizationId") organizationId: string) {
    const members = await this.prisma.user.findMany({
      where: { organizationId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
      },
      take: 50,
      orderBy: { createdAt: "desc" },
    });

    return { members };
  }
}
