# DataGurukul — Security Architecture & GitHub Governance

## 1. Execution Isolation Boundary (Critical)

User-submitted SQL and Python code **must never** execute inside the NestJS API process (`apps/api`).

All code execution is routed to `apps/execution` (Python + FastAPI) and isolated workers with the following mandatory controls:
- **Network disabled** by default inside execution workers.
- **Resource limits**: strict CPU, memory, process count, wall-clock timeout, and stdout/stderr size caps.
- **Filesystem**: ephemeral temporary filesystem only; no host filesystem mounts; no Docker socket access.
- **Privilege**: non-root user execution; no production credentials or environment secrets injected into worker containers.
- **Runtime hardening**: evaluate gVisor, Kata Containers, or Firecracker for multi-tenant hostile workloads (standard Docker containers alone are insufficient).
- **Scope for MVP**: approved SQL (DuckDB) and restricted Python (Polars/Pandas/PyArrow) operations only; no unrestricted shell access.
- **Validation & Audit**: strict input/output schema validation, automatic workspace cleanup, and immutable execution audit logs.

## 2. Application & Tenant Security

- **RBAC & Tenant Boundaries**: Every API endpoint and WebSocket channel enforces authenticated user identity, role, organization/tenant scope, and simulation ownership.
- **Data Room Access**: Datasets are served via short-lived signed URLs (S3/R2) or authorized backend previews with audit logging.
- **AI Teammate Safety**: AI personas cannot invent completed work, silently alter grades/rubrics, or access unrestricted DB/shell/infra. Every tool invocation is permission-checked and logged.
- **Secrets**: Never commit `.env` files, API keys, or private datasets. Validate all environment variables at startup.

## 3. GitHub Branch Protection Recommendations

### `main` (Production / Release)
- Require pull request before merging (at least 1–2 approvals).
- Dismiss stale pull request approvals when new commits are pushed.
- Require status checks to pass (all CI checks: lint, typecheck, unit, integration, Python tests, Prisma validation, builds, secret scanning).
- Restrict direct pushes and force-pushes (disabled for all users, including admins).
- Require linear history / signed commits where supported.

### `develop` (Integration)
- Require pull request before merging (at least 1 approval).
- Require all CI status checks to pass before merge.
- Disallow force-pushes and branch deletion.
