import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import {
  LoginRequestSchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  RegisterRequestSchema,
  VerifyEmailRequestSchema,
} from "@datagurukul/contracts";
import type { Request, Response } from "express";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import type { AuthenticatedUser } from "./auth.types";
import { parseWithSchema } from "./zod-validation.pipe";

function setSessionCookie(res: Response, token: string, expiresAt: string) {
  res.cookie("dg_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiresAt),
    path: "/",
  });
}

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  async register(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const input = parseWithSchema(RegisterRequestSchema, body);
    const result = await this.authService.register(input, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    setSessionCookie(res, result.accessToken, result.expiresAt);
    return result;
  }

  @Post("login")
  @HttpCode(200)
  async login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const input = parseWithSchema(LoginRequestSchema, body);
    const result = await this.authService.login(input, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    setSessionCookie(res, result.accessToken, result.expiresAt);
    return result;
  }

  @Post("logout")
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async logout(
    @Req() req: Request & { user: AuthenticatedUser },
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(req.user.sessionId, req.user.id, req.user.organizationId);
    res.clearCookie("dg_session", { path: "/" });
    return { loggedOut: true };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Req() req: Request & { user: AuthenticatedUser }) {
    return { user: req.user };
  }

  @Post("verify-email")
  @HttpCode(200)
  verifyEmail(@Body() body: unknown) {
    const input = parseWithSchema(VerifyEmailRequestSchema, body);
    return this.authService.verifyEmail(input);
  }

  @Post("password-reset/request")
  @HttpCode(200)
  requestPasswordReset(@Body() body: unknown) {
    const input = parseWithSchema(PasswordResetRequestSchema, body);
    return this.authService.requestPasswordReset(input);
  }

  @Post("password-reset/confirm")
  @HttpCode(200)
  confirmPasswordReset(@Body() body: unknown) {
    const input = parseWithSchema(PasswordResetConfirmSchema, body);
    return this.authService.confirmPasswordReset(input);
  }
}
