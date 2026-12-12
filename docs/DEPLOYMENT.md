# DataGurukul — Deployment & Operations Guide

## 1. Service Topology

- `apps/web` (Next.js App Router, port `3000`) -> Cloudflare CDN / Edge
- `apps/api` (NestJS Modular Monolith, port `4000`) -> Managed container hosting
- `apps/worker` (BullMQ consumer) -> Managed worker process
- `apps/ai-service` (Provider-independent LLM service, port `4100`) -> Internal network
- `apps/execution` (Python FastAPI + DuckDB/Polars/Pandas, port `8000`) -> **Hardened isolated runtime** (gVisor / Kata Containers / Firecracker, `network_mode: none`, non-root `sandbox` user, read-only rootfs)

## 2. Database & Seed Procedure

1. Provision managed PostgreSQL (`pgvector` enabled) and Redis.
2. Set `DATABASE_URL` and `REDIS_URL` in your deployment secret manager.
3. Run Prisma migrations:
   ```bash
   pnpm --filter @datagurukul/api exec prisma migrate deploy --schema=../../prisma/schema.prisma
   ```
4. Seed the initial Nexora Commerce MVP scenario:
   ```bash
   pnpm prisma:seed
   ```

## 3. Backup & Restore Verification

- Enable automated daily PostgreSQL snapshots + point-in-time recovery (PITR).
- Verify restore into a staging database monthly and run `pnpm prisma:validate` + health checks (`/health`, `/api/health`) before promoting.
