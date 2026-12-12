# ADR-002: Isolated Execution Boundary for User SQL and Python

- **Status:** Accepted
- **Date:** 2026-12-12

## Context
Users write and execute SQL and Python against realistic business datasets in the Developer Workspace. Executing untrusted user code inside the main API process or an unhardened container risks host compromise, credential theft, and lateral movement.

## Decision
1. Route all user SQL/Python execution to `apps/execution` (FastAPI + DuckDB/Polars/Pandas/PyArrow).
2. Prohibit user code execution in `apps/api`.
3. Enforce network-disabled execution, non-root UID, ephemeral temp storage, strict CPU/memory/time/output limits, and zero access to host mounts, Docker sockets, or production secrets.
4. Evaluate gVisor, Kata Containers, or Firecracker for production multi-tenant isolation before Phase 14 release.

## Consequences
- Slightly higher latency for code execution requests (acceptable; excluded from the `<300ms` standard API p95 target).
- Clear security boundary and independent scaling for compute-heavy analytics workloads.
