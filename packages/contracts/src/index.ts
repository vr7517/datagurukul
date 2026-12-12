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

export const CareerStreamSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  skills: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      category: z.string(),
      targetLevel: z.number().int(),
    }),
  ),
  steps: z.array(
    z.object({
      id: z.string(),
      orderIndex: z.number().int(),
      title: z.string(),
      description: z.string(),
      stepType: z.enum(["ASSESSMENT", "FOUNDATION", "SIMULATION", "DELIVERABLE", "EVALUATION"]),
      recommendedTrack: z.string(),
    }),
  ),
});
export type CareerStreamSummary = z.infer<typeof CareerStreamSummarySchema>;

export const EnrollCareerRequestSchema = z.object({
  careerStreamSlug: z.string().min(2).max(64),
});
export type EnrollCareerRequest = z.infer<typeof EnrollCareerRequestSchema>;

export const SubmitAssessmentRequestSchema = z.object({
  careerStreamSlug: z.string().min(2).max(64),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOption: z.string().min(1),
      }),
    )
    .min(1)
    .max(20),
});
export type SubmitAssessmentRequest = z.infer<typeof SubmitAssessmentRequestSchema>;

export const UpdatePathwayProgressRequestSchema = z.object({
  careerStreamSlug: z.string().min(2).max(64),
  completedStepId: z.string().min(1),
});
export type UpdatePathwayProgressRequest = z.infer<typeof UpdatePathwayProgressRequestSchema>;

export const VirtualCompanySummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  summary: z.string(),
  teams: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      name: z.string(),
      department: z.string(),
      mission: z.string(),
    }),
  ),
  teammates: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      title: z.string(),
      roleType: z.enum(["MANAGER", "SENIOR_ANALYST", "DATA_ENGINEER", "STAKEHOLDER", "MENTOR"]),
      bio: z.string(),
      teamId: z.string().nullable(),
      reportsToId: z.string().nullable(),
    }),
  ),
});
export type VirtualCompanySummary = z.infer<typeof VirtualCompanySummarySchema>;

export const JoinCompanyTeamRequestSchema = z.object({
  companySlug: z.string().min(2).max(64),
  teamSlug: z.string().min(2).max(64),
});
export type JoinCompanyTeamRequest = z.infer<typeof JoinCompanyTeamRequestSchema>;

export const TaskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "IN_REVIEW", "DONE"]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const UpdateTaskStatusRequestSchema = z.object({
  status: TaskStatusSchema,
});
export type UpdateTaskStatusRequest = z.infer<typeof UpdateTaskStatusRequestSchema>;

export const AttendMeetingRequestSchema = z.object({
  notes: z.string().trim().max(2000).optional(),
});
export type AttendMeetingRequest = z.infer<typeof AttendMeetingRequestSchema>;

export const DatasetFormatSchema = z.enum(["CSV", "PARQUET"]);
export type DatasetFormat = z.infer<typeof DatasetFormatSchema>;

export const DatasetColumnSchema = z.object({
  name: z.string().min(1),
  dataType: z.string().min(1),
  nullable: z.boolean().default(false),
  description: z.string().default(""),
});
export type DatasetColumn = z.infer<typeof DatasetColumnSchema>;

export const CreateDatasetVersionRequestSchema = z.object({
  format: DatasetFormatSchema,
  storageKey: z.string().min(3).max(512),
  checksumSha256: z.string().length(64),
  rowCount: z.number().int().nonnegative(),
  sizeBytes: z.number().int().positive(),
  schemaColumns: z.array(DatasetColumnSchema).min(1),
});
export type CreateDatasetVersionRequest = z.infer<typeof CreateDatasetVersionRequestSchema>;

export const DatasetPreviewQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
  search: z.string().trim().max(100).optional(),
});
export type DatasetPreviewQuery = z.infer<typeof DatasetPreviewQuerySchema>;

export const ExecutionLanguageSchema = z.enum(["SQL", "PYTHON"]);
export type ExecutionLanguage = z.infer<typeof ExecutionLanguageSchema>;

export const ExecuteCodeRequestSchema = z.object({
  language: ExecutionLanguageSchema,
  code: z.string().trim().min(1).max(20000),
  projectId: z.string().optional(),
});
export type ExecuteCodeRequest = z.infer<typeof ExecuteCodeRequestSchema>;

export const ExecuteCodeResponseSchema = z.object({
  status: z.enum(["ok", "error"]),
  durationMs: z.number().int().nonnegative(),
  columns: z.array(z.string()).default([]),
  rows: z.array(z.record(z.unknown())).default([]),
  stdout: z.string().default(""),
  error: z.string().nullable().default(null),
});
export type ExecuteCodeResponse = z.infer<typeof ExecuteCodeResponseSchema>;

export const SelectTechnologyRequestSchema = z.object({
  projectId: z.string().min(1),
  technologySlug: z.string().min(1).max(64),
  choiceMode: z.enum(["FREE_CHOICE", "RECOMMENDED_CHOICE", "CHALLENGE_MODE"]),
});
export type SelectTechnologyRequest = z.infer<typeof SelectTechnologyRequestSchema>;

export const StartSimulationRequestSchema = z.object({
  scenarioSlug: z.string().min(2).max(64),
});
export type StartSimulationRequest = z.infer<typeof StartSimulationRequestSchema>;

export const TriggerSimulationEventRequestSchema = z.object({
  eventType: z.string().min(2).max(64),
  title: z.string().min(2).max(200),
  payload: z.record(z.unknown()).optional(),
});
export type TriggerSimulationEventRequest = z.infer<typeof TriggerSimulationEventRequestSchema>;

export const AiPersonaRoleSchema = z.enum([
  "PROJECT_MANAGER",
  "SENIOR_ANALYST",
  "DATA_ENGINEER",
  "BUSINESS_STAKEHOLDER",
  "CAREER_MENTOR",
]);
export type AiPersonaRole = z.infer<typeof AiPersonaRoleSchema>;

export const AiChatRequestSchema = z.object({
  personaRole: AiPersonaRoleSchema,
  message: z.string().trim().min(1).max(4000),
  simulationId: z.string().optional(),
  requestedTool: z.string().optional(),
});
export type AiChatRequest = z.infer<typeof AiChatRequestSchema>;

export const SubmitDeliverableRequestSchema = z.object({
  projectId: z.string().min(1),
  technologySlug: z.string().min(1).max(64),
  executiveSummary: z.string().trim().min(20).max(4000),
  findingsMarkdown: z.string().trim().min(20).max(20000),
  evidenceArtifacts: z
    .array(
      z.object({
        kind: z.enum(["SQL_QUERY", "PYTHON_SCRIPT", "CHART", "REPORT"]),
        title: z.string().min(1),
        reference: z.string().min(1),
      }),
    )
    .min(1),
  completionMinutes: z.number().int().positive().max(10080),
});
export type SubmitDeliverableRequest = z.infer<typeof SubmitDeliverableRequestSchema>;

export const PublishPortfolioEntryRequestSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  companyName: z.string().trim().min(2).max(120),
  verifiedSummary: z.string().trim().min(20).max(2000),
  technologies: z.array(z.string().min(1)).min(1),
  isPublic: z.boolean().default(false),
});
export type PublishPortfolioEntryRequest = z.infer<typeof PublishPortfolioEntryRequestSchema>;

export const AdminCreateCompanyRequestSchema = z.object({
  slug: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  industry: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(10).max(2000),
});
export type AdminCreateCompanyRequest = z.infer<typeof AdminCreateCompanyRequestSchema>;

export const AdminCreateScenarioRequestSchema = z.object({
  slug: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  companySlug: z.string().min(2).max(64),
  careerSlug: z.string().min(2).max(64),
  description: z.string().trim().min(10).max(2000),
  stages: z.array(z.string().min(2)).min(2),
});
export type AdminCreateScenarioRequest = z.infer<typeof AdminCreateScenarioRequestSchema>;

export const AdminUpsertRubricRequestSchema = z.object({
  slug: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  technicalWeight: z.number().int().min(0).max(100),
  businessWeight: z.number().int().min(0).max(100),
  outputWeight: z.number().int().min(0).max(100),
  problemSolvingWeight: z.number().int().min(0).max(100),
  communicationWeight: z.number().int().min(0).max(100),
});
export type AdminUpsertRubricRequest = z.infer<typeof AdminUpsertRubricRequestSchema>;

export const AdminUpdateUserRoleRequestSchema = z.object({
  role: UserRoleSchema,
});
export type AdminUpdateUserRoleRequest = z.infer<typeof AdminUpdateUserRoleRequestSchema>;
