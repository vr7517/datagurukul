# DataGurukul — Production Release Checklist

## Quality & Testing
- [x] `pnpm prisma:validate` passes
- [x] `pnpm lint` passes across all workspace packages
- [x] `pnpm typecheck` passes across all workspace packages
- [x] `pnpm test` (Vitest unit, RBAC/tenant, and E2E journey tests) passes
- [x] `pnpm build` passes across all apps and packages
- [x] `pytest -v` in `apps/execution` passes (SQL & Python sandbox security tests)

## Security & Isolation
- [x] User SQL/Python executes exclusively in `apps/execution` (never inside `apps/api`)
- [x] `apps/execution` Docker profile enforces non-root user, `network_mode: none`, `read_only: true`, memory/CPU/PID limits
- [x] `AuthGuard`, `RolesGuard`, and `TenantGuard` enforce RBAC and organization isolation
- [x] AI Teammate tool calls are allowlisted per persona and audit-logged
- [x] Portfolio entries default to `isPublic: false`
- [ ] Configure production secrets (`JWT_SECRET`, `DATABASE_URL`, `REDIS_URL`, `S3_*`, `SENTRY_DSN`) in secret manager
- [ ] Evaluate gVisor / Kata Containers / Firecracker runtime in target cloud environment
- [ ] Configure GitHub branch protection on `main` and `develop`
- [ ] Human release approval before merging `develop` -> `main`
