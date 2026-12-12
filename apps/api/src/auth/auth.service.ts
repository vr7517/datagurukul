import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type {
  AuthResponse,
  LoginRequest,
  PasswordResetConfirm,
  PasswordResetRequest,
  RegisterRequest,
  UserProfile,
  VerifyEmailRequest,
} from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { validateApiEnv } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  signSessionToken,
  verifyPassword,
} from "./crypto.util";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private toUserProfile(user: {
    id: string;
    email: string;
    fullName: string;
    role: UserProfile["role"];
    organizationId: string | null;
    emailVerifiedAt: Date | null;
    createdAt: Date;
  }): UserProfile {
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

  private async issueSession(
    user: {
      id: string;
      email: string;
      fullName: string;
      role: UserProfile["role"];
      organizationId: string | null;
      emailVerifiedAt: Date | null;
      createdAt: Date;
    },
    meta?: { ipAddress?: string; userAgent?: string },
  ): Promise<AuthResponse> {
    const env = validateApiEnv();
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000);
    const rawSessionSecret = generateOpaqueToken(32);

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawSessionSecret),
        expiresAt,
        ipAddress: meta?.ipAddress ?? null,
        userAgent: meta?.userAgent ?? null,
      },
    });

    const accessToken = signSessionToken(
      {
        sub: user.id,
        sid: session.id,
        role: user.role,
        orgId: user.organizationId,
        exp: Math.floor(expiresAt.getTime() / 1000),
      },
      env.JWT_SECRET,
    );

    return {
      user: this.toUserProfile(user),
      accessToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async register(
    input: RegisterRequest,
    meta?: { ipAddress?: string; userAgent?: string },
  ): Promise<AuthResponse> {
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists");
    }

    let organizationId: string | null = null;
    if (input.organizationSlug) {
      const org = await this.prisma.organization.upsert({
        where: { slug: input.organizationSlug },
        update: {},
        create: {
          slug: input.organizationSlug,
          name: input.organizationSlug,
        },
      });
      organizationId = org.id;
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: input.fullName,
        passwordHash,
        organizationId,
      },
    });

    const verifyToken = generateOpaqueToken(32);
    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: "EMAIL_VERIFY",
        tokenHash: hashToken(verifyToken),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    });

    await this.audit.record({
      actorId: user.id,
      organizationId: user.organizationId,
      action: "AUTH_REGISTER",
      resourceType: "User",
      resourceId: user.id,
    });

    return this.issueSession(user, meta);
  }

  async login(
    input: LoginRequest,
    meta?: { ipAddress?: string; userAgent?: string },
  ): Promise<AuthResponse> {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive || !(await verifyPassword(input.password, user.passwordHash))) {
      await this.audit.record({
        actorId: user?.id ?? null,
        organizationId: user?.organizationId ?? null,
        action: "AUTH_LOGIN_FAILED",
        resourceType: "User",
        resourceId: user?.id ?? null,
        metadata: { email },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    await this.audit.record({
      actorId: user.id,
      organizationId: user.organizationId,
      action: "AUTH_LOGIN",
      resourceType: "User",
      resourceId: user.id,
    });

    return this.issueSession(user, meta);
  }

  async logout(sessionId: string, actorId: string, organizationId: string | null): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId: actorId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.audit.record({
      actorId,
      organizationId,
      action: "AUTH_LOGOUT",
      resourceType: "Session",
      resourceId: sessionId,
    });
  }

  async requestPasswordReset(input: PasswordResetRequest): Promise<{ accepted: true }> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (user && user.isActive) {
      const token = generateOpaqueToken(32);
      await this.prisma.verificationToken.create({
        data: {
          userId: user.id,
          type: "PASSWORD_RESET",
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });
      await this.audit.record({
        actorId: user.id,
        organizationId: user.organizationId,
        action: "PASSWORD_RESET_REQUESTED",
        resourceType: "User",
        resourceId: user.id,
      });
    }

    return { accepted: true };
  }

  async confirmPasswordReset(input: PasswordResetConfirm): Promise<{ reset: true }> {
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(input.token) },
      include: { user: true },
    });

    if (
      !record ||
      record.type !== "PASSWORD_RESET" ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException("Invalid or expired password reset token");
    }

    const passwordHash = await hashPassword(input.newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.audit.record({
      actorId: record.userId,
      organizationId: record.user.organizationId,
      action: "PASSWORD_RESET_COMPLETED",
      resourceType: "User",
      resourceId: record.userId,
    });

    return { reset: true };
  }

  async verifyEmail(input: VerifyEmailRequest): Promise<{ verified: true }> {
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(input.token) },
      include: { user: true },
    });

    if (
      !record ||
      record.type !== "EMAIL_VERIFY" ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException("Invalid or expired verification token");
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    await this.audit.record({
      actorId: record.userId,
      organizationId: record.user.organizationId,
      action: "EMAIL_VERIFIED",
      resourceType: "User",
      resourceId: record.userId,
    });

    return { verified: true };
  }
}
