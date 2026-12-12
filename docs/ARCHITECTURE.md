# DataGurukul — Architecture Overview

## 1. Architectural Style

DataGurukul is structured as a **pnpm + Turborepo monorepo** using a **modular monolith** for the core business domain (`apps/api` + `apps/worker`), paired with a **strictly isolated Python execution service** (`apps/execution`) and a **dedicated AI orchestration service/module** (`apps/ai-service`).

```
+-------------------------------------------------------------------+
|                        Cloudflare Edge / CDN                      |
+---------------------------------+---------------------------------+
                                  |
                                  v
+---------------------------------+---------------------------------+
|   apps/web (Next.js, React, TS, Tailwind, shadcn/ui, R3F, Monaco) |
+-------+-------------------------+-------------------------+-------+
        | REST / WS               | SSE                     |
        v                         v                         |
+-------+-------------------------+-------+                 |
|  apps/api (NestJS Modular Monolith)     |                 |
|  - Identity, Career, Company, Teams     |                 |
|  - Projects, Tasks, Meetings, Comms     |                 |
|  - Data Room, Workspace, Tech Choices   |                 |
|  - Simulation Engine, Evaluation,       |                 |
|    Portfolio & Admin                    |                 |
+---+---------------+---------------+-----+                 |
    |               |               |                       |
    | BullMQ        | HTTP/Internal | Internal              |
    v               v               v                       |
+---+-------+  +----+--------+  +---+---------------+       |
|apps/worker|  |apps/ai-svc  |  |apps/execution     |       |
|(Async Jobs|  |(Provider-   |  |(FastAPI, DuckDB,  |       |
| Eval,     |  | independent |  | Polars, Pandas,   |       |
| Outbox)   |  | LLM Adapter)|  | PyArrow - Sandbox)|       |
+---+-------+  +-------------+  +-------------------+       |
    |                                                       |
    +-------------------+-----------------------------------+
                        v
+-------------------------------------------------------------------+
|  PostgreSQL (Prisma + pgvector) | Redis | S3/R2 | OTel + Sentry   |
+-------------------------------------------------------------------+
```

## 2. Repository Structure

```text
datagurukul/
├── apps/
│   ├── web/              # Next.js App Router frontend (Light-first Spatial Minimalism)
│   ├── api/              # NestJS REST, WebSocket, and SSE API (modular monolith)
│   ├── worker/           # BullMQ background workers (evaluation, outbox, notifications)
│   ├── execution/        # Python + FastAPI isolated SQL/Python execution service
│   └── ai-service/       # Provider-independent LLM & AI teammate orchestration
├── packages/
│   ├── contracts/        # Shared Zod/DTO schemas & OpenAPI types
│   ├── ui/               # Shared shadcn/ui + spatial minimalism primitives
│   ├── design-tokens/    # Canonical colors, spacing, typography, motion tokens
│   ├── events/           # Domain event definitions & outbox payload contracts
│   ├── simulation-sdk/   # Scenario definition & state-machine types/helpers
│   ├── eslint-config/    # Shared ESLint configuration
│   └── typescript-config/# Shared tsconfig bases
├── scenarios/
│   └── nexora-commerce/  # Initial MVP scenario: Revenue Decline Investigation
├── prisma/
│   ├── schema.prisma     # PostgreSQL + pgvector schema
│   └── migrations/       # Versioned Prisma migrations
├── infrastructure/
│   ├── docker/           # Local dev & hardened execution container configs
│   ├── cloud/            # Managed hosting & R2/S3 IaC/manifests
│   ├── security/         # Sandbox profiles (gVisor/Kata/Firecracker evaluation)
│   └── monitoring/       # OpenTelemetry & Sentry configuration
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── security/
│   ├── scenarios/
│   └── DECISIONS/        # Architecture Decision Records (ADRs)
└── .github/
    ├── workflows/
    ├── ISSUE_TEMPLATE/
    └── pull_request_template.md
```

## 3. Core Workflow & 15 Interconnected Modules

`Company -> Team -> Meeting -> Assignment -> Data -> Investigation -> Solution -> Presentation -> Evaluation -> Career Intelligence`

1. **Identity & User Management**: Registration, login, RBAC, tenant/organization boundaries, audit logs.
2. **Career Pathways**: Career stream catalogue (initial: Data Analyst), skill requirements, initial assessment, recommended pathway.
3. **Virtual Companies**: Company directory (initial: Nexora Commerce), company profile, environment.
4. **Teams & Organizational Structure**: Org chart, teams, virtual roles, manager & teammate profiles.
5. **Projects**: Project creation, assignment, deliverables.
6. **Tasks & Assignments**: Task lifecycle, dependencies, priorities, deadlines.
7. **Meetings**: Manager kickoff, agenda, notes, attendance, real-time updates.
8. **Communication**: Team threads, notifications, WebSocket presence.
9. **Data Room**: Dataset catalogue, CSV/Parquet uploads, versioning, data dictionary, schema inspection, signed file access.
10. **Developer Workspace**: Monaco Editor, SQL workspace, restricted Python workspace, execution history.
11. **Technology Choices**: Technology registry, Free Choice / Recommended Choice / Challenge Mode per assignment.
12. **Simulation Engine**: Scenario versions (immutable once started), simulation instances, business events, unexpected requirements.
13. **AI Teammates**: Project Manager, Senior Data Analyst, Data Engineer, Business Stakeholder, Career Mentor — permission-bound, audited tool calls, SSE streaming.
14. **Evaluation System**: Rubric-driven evidence capture (Technical 30%, Business 25%, Output 20%, Problem-solving 15%, Communication 10% + separate efficiency metric).
15. **Performance Intelligence & Portfolio**: Skill profiles, technology performance history, report cards, shareable verified project summaries.

## 4. Design System Architecture

- **Theme**: Light-first Spatial Minimalism (optional dark mode).
- **Tokens**:
  - Background: `#F7F7F4`
  - Surface: `#FFFFFF`
  - Primary Text: `#202124`
  - Secondary Text: `#777A7D`
  - Borders: `#E8E8E4`
  - Muted Accent: `#647D91`
- **Motion & 3D**: Motion for React & GSAP for purposeful transitions; Three.js / R3F / Drei used selectively with offscreen pause, reduced-motion support, and 2D fallbacks.
- **Performance**: Server Components by default, lazy-loaded Monaco / ECharts / Three.js, virtualized data tables.
