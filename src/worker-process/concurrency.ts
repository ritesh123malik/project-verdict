/**
 * Per-queue concurrency tuning based on stage resource profiles:
 * - High I/O / DB aggregation: 5-10 concurrency
 * - LLM completion calls: 3-5 concurrency
 * - Heavy disk / container tasks: 1-2 concurrency
 */
export const CONCURRENCY_SETTINGS: Record<string, number> = {
  "diff-parsing": 10,
  "claim-extraction": 5,
  "verification-planning": 5,
  "repo-clone": 2,
  "sandbox-execution": 2,
  "evidence-collection": 10,
  evaluation: 5,
  "retry-orchestration": 5,
  "codex-fix-invocation": 1,
  scoring: 10,
};
