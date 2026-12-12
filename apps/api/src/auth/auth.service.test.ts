import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../audit/audit.service";
import type { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
import { hashPassword } from "./crypto.util";

describe("AuthService", () => {
  it("registers a new user, creates session, and logs audit event", async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: "u_1",
          email: "aarav@nexora.example",
          fullName: "Aarav",
          role: "LEARNER",
          organizationId: "org_1",
          emailVerifiedAt: null,
          createdAt: new Date(),
        }),
      },
      organization: {
        upsert: vi.fn().mockResolvedValue({ id: "org_1", slug: "nexora-commerce" }),
      },
      verificationToken: {
        create: vi.fn().mockResolvedValue({ id: "vt_1" }),
      },
      session: {
        create: vi.fn().mockResolvedValue({ id: "sess_1" }),
      },
    } as unknown as PrismaService;

    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const service = new AuthService(prisma, audit);

    const res = await service.register({
      email: "Aarav@nexora.example",
      fullName: "Aarav",
      password: "password123",
      organizationSlug: "nexora-commerce",
    });

    expect(res.user.email).toBe("aarav@nexora.example");
    expect(res.accessToken).toContain(".");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "AUTH_REGISTER", actorId: "u_1" }),
    );
  });

  it("rejects duplicate email registration", async () => {
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue({ id: "existing" }) },
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;
    const service = new AuthService(prisma, audit);

    await expect(
      service.register({ email: "dup@nexora.example", fullName: "Dup", password: "password123" }),
    ).rejects.toThrow(ConflictException);
  });

  it("logs failed login and rejects invalid credentials", async () => {
    const passwordHash = await hashPassword("correct-password");
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "u_1",
          email: "aarav@nexora.example",
          passwordHash,
          isActive: true,
          organizationId: null,
        }),
      },
    } as unknown as PrismaService;
    const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const service = new AuthService(prisma, audit);

    await expect(
      service.login({ email: "aarav@nexora.example", password: "wrong-password" }),
    ).rejects.toThrow(UnauthorizedException);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "AUTH_LOGIN_FAILED" }),
    );
  });
});
