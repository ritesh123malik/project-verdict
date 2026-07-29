# Verdict: Known Limitations

This document serves as an honest, consolidated audit of every known limitation, edge case, and architectural constraint flagged across Volumes 1–4 of Verdict's development. We believe in surfacing constraints transparently rather than hiding them.

---

## 1. Sandbox Execution & Network Isolation

_Source: Volume 2 (`docs/backend/sandbox-execution.md`)_

Verdict enforces a strict security boundary by executing all untrusted code in a Docker sandbox with the `--network none` flag. While this guarantees isolation, it introduces inherent limitations:

- **Runtime Downloads**: Any test suite that requires fetching data at runtime (e.g., executing `npm install` dynamically during a test, downloading remote binaries, or pulling external models) will inherently fail.
- **Unmocked Third-Party APIs**: Tests that attempt to call live, unmocked REST APIs will fail. Codex cannot fix the remote endpoint; it can only write local mock overrides.

## 2. The Codex Retry Loop

_Source: Volume 2 (`docs/backend/retry-loop-known-limitations.md`)_

The autonomous retry loop is powerful but has strict boundaries to prevent runaway execution:

- **Flaky Tests**: If a target repository contains non-deterministic flaky tests (e.g., a timer race condition that passes 50% of the time), the retry loop may exhaust its rounds attempting to fix a phantom issue without identifying a structural root cause.
- **External Dependencies**: If a required fix involves modifying an external npm dependency, a separate private repository, or a global system package outside the workspace root, Verdict's `safeResolvePath` mechanism intentionally blocks access.
- **Merge Conflicts**: If a generated patch is severely malformed or conflicts with the existing codebase structure, the orchestrator immediately aborts the run rather than prompting for interactive conflict resolution.

## 3. Scalability & Concurrency Bottlenecks

_Source: Volume 4 (`docs/production/scalability-review.md` & `docs/load-testing-capacity.md`)_

- **Worker Node Constraints**: Currently, the execution layer is bound to a single Node.js worker hosted on Render, which spins up local Docker Engine containers. This single-host approach creates a hard CPU/RAM bottleneck if 10+ PRs hit the webhook simultaneously.
- **Queue Backpressure**: While BullMQ buffers the jobs reliably, a high volume of concurrent PRs will currently result in increased execution latency rather than parallel horizontal scaling.

## 4. Security & Authentication

_Source: Volume 1 (`docs/github-oauth-setup.md`)_

- **Token Storage Encryption**: While GitHub App installation tokens are heavily scoped, storing OAuth tokens for individual user sessions currently relies on standard database column storage rather than an explicit application-level encryption-at-rest layer (flagged as an open risk during Volume 1).
