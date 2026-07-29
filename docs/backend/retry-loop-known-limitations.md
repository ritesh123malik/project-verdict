# Retry Loop Architecture & Known Limitations

This document provides a precise, honest specification of what Verdict AI's autonomous retry loop (`retry-orchestration` + `codex-fix-invocation`) handles, along with an explicit list of known limitations and edge cases.

---

## Handled Features & Safety Guarantees

1. **Strict 3-Round Cap**: Bounded retry iterations tracked per `claimId` in Postgres via `RetryAttempt.roundNumber`. Cap exhaustion transitions the claim to `status: "retry_exhausted"`.
2. **Concurrent Round Guard**: Database-level `@@unique([claimId, roundNumber])` constraint on `RetryAttempt` prevents duplicate rounds from being created if a queue job is redelivered.
3. **Scoped File Writes**: `write_file` tool execution inside the Codex agent loop is strictly checked against the claim's `suggestedScope` and `filesImplicated`, preventing a fix for Claim A from polluting files belonging to Claim B.
4. **Stale SHA Abandonment**: When a PR is force-pushed mid-loop, `retry-orchestrator` detects that a newer `PipelineRun` exists for the PR and abandons the stale run cleanly.
5. **Auditable Diffs**: Every fix attempt persists a unified diff (`CodexFixAttempt.diffProduced`) unconditionally, even if the patch fails to apply or fails re-verification.

---

## Known System Limitations (Judge Q&A Reference)

While the retry loop handles isolated single-file and multi-file code fixes, the following scenarios are outside the system's current design boundary:

### 1. Cross-Repository / Multi-Package Monorepo Dependency Fixes

- **Scope**: The Codex fix loop operates within the cloned target repository workspace directory.
- **Limitation**: If a fix requires modifying an external npm dependency, a separate private repository, or a global system package outside the workspace root, `safeResolvePath` intentionally blocks access.

### 2. Live Network / External API Fixture Mocking

- **Scope**: Untrusted execution occurs inside a network-isolated Docker sandbox (`--net=none`).
- **Limitation**: If a test fails because it attempts live network requests (e.g. calling an unmocked third-party REST API), Codex cannot fix the live endpoint. It can only mock the call locally in code.

### 3. Infinite Flaky Test Loops

- **Scope**: The 3-round retry cap limits total execution passes.
- **Limitation**: If a target repo contains a non-deterministic flaky test (e.g., race condition in a test timer that passes 50% of the time), the retry loop may spend rounds re-evaluating without identifying a root cause in code.

### 4. Interactive Command Prompts During Patch Application

- **Scope**: `applyDiff` executes `patch -p1 --forward --batch`.
- **Limitation**: If a patch is severely malformed or conflicting, `patch` aborts immediately with an error rather than prompting for interactive conflict resolution.
