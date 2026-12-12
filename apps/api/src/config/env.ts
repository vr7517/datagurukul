import { ApiEnvSchema, type ApiEnv } from "@datagurukul/contracts";

export function validateApiEnv(raw: NodeJS.ProcessEnv = process.env): ApiEnv {
  return ApiEnvSchema.parse(raw);
}
