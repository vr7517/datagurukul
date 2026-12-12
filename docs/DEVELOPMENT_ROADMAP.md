# DataGurukul — Development Roadmap & Milestone Backlog

## Phase 0 — Repository Audit and Planning (Current)
- **Objective**: Establish repository baseline, GitHub workflow, architecture docs, ADRs, risk register, and Phase 1 plan.
- **Deliverables**: Audit report, `ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_STATUS.md`, `SECURITY.md`, ADRs, `.github/` templates.

## Phase 1 — Project Foundation
- **Objective**: Runnable monorepo where all core services start and pass health checks.
- **Tasks**:
  1. Configure `pnpm-workspace.yaml`, `turbo.json`, root `package.json`, `packages/eslint-config`, `packages/typescript-config`.
  2. Create `packages/design-tokens` and `packages/contracts`.
  3. Bootstrap `apps/web` (Next.js + Tailwind + shadcn/ui + `/api/health`).
  4. Bootstrap `apps/api` (NestJS + Prisma + env validation + structured logging + `/health`).
  5. Bootstrap `apps/worker` (BullMQ + Redis connection + health check).
  6. Bootstrap `apps/execution` (Python 3.12 + FastAPI + DuckDB/Polars/Pandas/PyArrow + `/health`).
  7. Bootstrap `apps/ai-service` (provider-independent adapter skeleton + `/health`).
  8. Configure `prisma/schema.prisma` baseline and Docker Compose dev stack.
  9. Add GitHub Actions CI workflows (lint, typecheck, unit tests, Prisma validate, Python tests, builds).

## Phase 2 — UI Foundation and Design System
- Application shell, responsive navigation, spatial panels, light-first theme (`#F7F7F4` / `#FFFFFF` / `#202124`), optional dark mode, typography/spacing/motion primitives, loading/empty/error/success states.

## Phase 3 — Identity and User Management
- Registration, login, secure sessions, RBAC, organization/tenant boundaries, password reset/verification, audit logging.

## Phase 4 — Career Pathways
- Career stream catalogue (Data Analyst), user career selection, skill requirements, initial assessment, recommended pathway, progress tracking.

## Phase 5 — Virtual Companies and Teams
- Company directory (Nexora Commerce), company profile, org chart, teams, virtual roles, manager/teammate profiles, membership permissions.

## Phase 6 — Projects, Tasks, and Meetings
- Project assignment, task lifecycle & dependencies, priority/deadlines, manager kickoff meeting, agenda/notes, real-time WebSocket updates & notifications.

## Phase 7 — Data Room
- Dataset catalogue, CSV/Parquet uploads, versioning, data dictionary, schema inspection, preview/filtering, signed file access, dataset audit history.

## Phase 8 — Developer Workspace and Technology Choices
- Monaco Editor, SQL & restricted Python workspaces, query execution & result preview, execution history, technology registry (Free / Recommended / Challenge modes).

## Phase 9 — Simulation Engine
- Scenario definitions & immutable versions, simulation instance lifecycle, task state transitions, business events, controlled unexpected requirements.

## Phase 10 — AI Teammates
- 5 personas (PM, Senior Data Analyst, Data Engineer, Business Stakeholder, Career Mentor), SSE streaming, permission-bound audited tool calls.

## Phase 11 — Evaluation System
- Assignment rubrics (Technical 30%, Business 25%, Output 20%, Problem-solving 15%, Communication 10% + efficiency metric), evidence capture, reviewer feedback, confidence & recency.

## Phase 12 — Performance Intelligence and Portfolio
- Skill profiles, technology performance history & comparisons, career readiness indicators, report cards, shareable verified portfolio entries.

## Phase 13 — Admin and Scenario Management
- Admin dashboard, scenario authoring, dataset/rubric/persona management, user/org admin, version publishing & rollback.

## Phase 14 — Quality, Security, and Release
- E2E testing, tenant isolation & sandbox penetration testing, load testing, accessibility review, backup/restore verification, monitoring/alerting, production release checklist.

---

## Initial MVP End-to-End Target
**Company**: Nexora Commerce | **Career**: Data Analyst | **Project**: Revenue Decline Investigation ("Revenue has declined even though order volume is increasing.")
