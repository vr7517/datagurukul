import { z } from "zod";

export const ServiceHealthSchema = z.object({
  status: z.enum(["ok", "degraded", "down"]),
  service: z.string(),
  version: z.string(),
  timestamp: z.string(),
  checks: z.record(z.enum(["ok", "unavailable", "error"])).optional(),
});

export type ServiceHealth = z.infer<typeof ServiceHealthSchema>;

export const ApiEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16).default("dev-only-jwt-secret-change-in-production"),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(168),
});

export type ApiEnv = z.infer<typeof ApiEnvSchema>;

export const UserRoleSchema = z.enum(["LEARNER", "MENTOR", "ORG_ADMIN", "PLATFORM_ADMIN"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const RegisterRequestSchema = z.object({
  email: z.string().trim().email().max(254),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(8).max(128),
  organizationSlug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const UserProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  role: UserRoleSchema,
  organizationId: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const UpdateProfileRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const AuthResponseSchema = z.object({
  user: UserProfileSchema,
  accessToken: z.string(),
  expiresAt: z.string(),
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const PasswordResetRequestSchema = z.object({
  email: z.string().trim().email().max(254),
});
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

export const PasswordResetConfirmSchema = z.object({
  token: z.string().min(16).max(256),
  newPassword: z.string().min(8).max(128),
});
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(16).max(256),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;
