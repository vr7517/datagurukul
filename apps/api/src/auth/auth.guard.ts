import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { validateApiEnv } from "../config/env";
import type { AuthenticatedUser } from "./auth.types";
import { verifySessionToken } from "./crypto.util";

function extractCookieToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === "dg_session") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthenticatedUser;
    }>();

    const authHeader = request.headers.authorization;
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const token = bearer ?? extractCookieToken(request.headers.cookie);

    if (!token) {
      throw new UnauthorizedException("Missing authentication token");
    }

    const env = validateApiEnv();
    const payload = verifySessionToken(token, env.JWT_SECRET);
    if (!payload) {
      throw new UnauthorizedException("Invalid or expired session token");
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now() ||
      !session.user.isActive
    ) {
      throw new UnauthorizedException("Session revoked or expired");
    }

    request.user = {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      role: session.user.role,
      organizationId: session.user.organizationId,
      sessionId: session.id,
    };

    return true;
  }
}
