import { ForbiddenException, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import type { AuthenticatedUser } from "./auth.types";
import { RolesGuard } from "./roles.guard";
import { TenantGuard } from "./tenant.guard";

function mockContext(
  user: AuthenticatedUser | undefined,
  params: Record<string, string> = {},
): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user, params, query: {} }),
    }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard & TenantGuard", () => {
  it("enforces required roles", () => {
    const reflector = {
      getAllAndOverride: () => ["ORG_ADMIN", "PLATFORM_ADMIN"],
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    const learner: AuthenticatedUser = {
      id: "u1",
      email: "a@b.com",
      fullName: "Learner",
      role: "LEARNER",
      organizationId: "org1",
      sessionId: "s1",
    };

    expect(() => guard.canActivate(mockContext(learner))).toThrow(ForbiddenException);
    expect(guard.canActivate(mockContext({ ...learner, role: "ORG_ADMIN" }))).toBe(true);
  });

  it("enforces tenant boundaries for non-platform admins", () => {
    const guard = new TenantGuard();
    const orgAdmin: AuthenticatedUser = {
      id: "u2",
      email: "admin@org1.com",
      fullName: "Org Admin",
      role: "ORG_ADMIN",
      organizationId: "org1",
      sessionId: "s2",
    };

    expect(guard.canActivate(mockContext(orgAdmin, { organizationId: "org1" }))).toBe(true);
    expect(() => guard.canActivate(mockContext(orgAdmin, { organizationId: "org2" }))).toThrow(
      ForbiddenException,
    );
    expect(
      guard.canActivate(mockContext({ ...orgAdmin, role: "PLATFORM_ADMIN" }, { organizationId: "org2" })),
    ).toBe(true);
  });
});
