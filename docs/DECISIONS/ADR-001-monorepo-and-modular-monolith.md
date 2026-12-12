# ADR-001: pnpm + Turborepo Monorepo and Modular Monolith

- **Status:** Accepted
- **Date:** 2026-12-12

## Context
DataGurukul spans a Next.js frontend, a NestJS backend with 15 interconnected domain modules, a BullMQ background worker, an isolated Python FastAPI execution service, and an AI orchestration service, plus shared contracts and design tokens.

## Decision
1. Use a **pnpm workspace + Turborepo** monorepo (`apps/*`, `packages/*`).
2. Implement the core 15 business modules as a **modular monolith** inside `apps/api` (with `apps/worker` for async jobs), rather than splitting into premature microservices.
3. Keep `apps/execution` (Python/FastAPI) as a separate isolated service and `apps/ai-service` as a dedicated service/module behind a provider-independent LLM adapter.

## Consequences
- Shared TypeScript contracts (`packages/contracts`) and design tokens (`packages/design-tokens`) stay in sync across frontend and backend.
- Domain boundaries are enforced via NestJS modules and Prisma transactions without distributed-transaction overhead.
- Python code execution remains physically and security-isolated from the Node.js API.
