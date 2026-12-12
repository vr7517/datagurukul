import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import type { AuthenticatedUser } from "./auth.types";

/**
 * Enforces organization/tenant boundaries for requests carrying an organizationId param/query.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      params?: Record<string, string>;
      query?: Record<string, string>;
    }>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException("Authentication required");
    }

    if (user.role === "PLATFORM_ADMIN") {
      return true;
    }

    const targetOrgId = request.params?.organizationId ?? request.query?.organizationId;
    if (targetOrgId && targetOrgId !== user.organizationId) {
      throw new ForbiddenException("Cross-organization access denied");
    }

    return true;
  }
}
