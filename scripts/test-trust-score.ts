/**
 * Unit tests for the trust score calculator.
 *
 * These tests are entirely in-process — no database, no network, no AI.
 * The calculator is a pure function, so they run fast and deterministically.
 *
 * Each scenario documents the expected hand-computed value to make
 * docs/backend/trust-score-formula.md claims directly verifiable.
 */
import { calculateTrustScore, ClaimSummary } from "../src/lib/trust-score/calculator";
import { SCORE_NO_CLAIMS } from "../src/lib/trust-score/formula";

let passed = 0;
let failed = 0;

function assert(label: string, condition: boolean, details?: string) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}${details ? ` — ${details}` : ""}`);
    failed++;
  }
}

function runScenario(
  label: string,
  claims: ClaimSummary[],
  expectedScore: number,
  expectedStatus?: string,
) {
  const result = calculateTrustScore(claims);
  console.log(`\n[SCENARIO] ${label}`);
  console.log(`  Claims: ${claims.length}, Score: ${result.score}, Status: ${result.status}`);
  assert(`score === ${expectedScore}`, result.score === expectedScore, `got ${result.score}`);
  if (expectedStatus) {
    assert(
      `status === "${expectedStatus}"`,
      result.status === expectedStatus,
      `got ${result.status}`,
    );
  }
}

// ── Scenario 1: Zero claims (edge case — empty PR) ─────────────────────────────
runScenario("Zero claims (e.g., trivial version bump)", [], SCORE_NO_CLAIMS, "no_claims_to_verify");

// ── Scenario 2: All confirmed, no retries ──────────────────────────────────────
// 3 claims × 1.0 base = 3.0 / 3.0 × 100 = 100
runScenario(
  "All confirmed, zero retries",
  [
    { claimId: "c1", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c2", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c3", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 },
  ],
  100,
  "scored",
);

// ── Scenario 3: All contradicted ───────────────────────────────────────────────
// 3 claims × 0.0 base = 0.0 / 3.0 × 100 = 0
runScenario(
  "All contradicted",
  [
    { claimId: "c1", verdict: "contradicted", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c2", verdict: "contradicted", claimStatus: "evaluated", retryRounds: 0 },
  ],
  0,
  "scored",
);

// ── Scenario 4: All unverified ─────────────────────────────────────────────────
// 3 claims × 0.5 base = 1.5 / 3.0 × 100 = 50
runScenario(
  "All unverified",
  [
    { claimId: "c1", verdict: "unverified", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c2", verdict: "unverified", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c3", verdict: "unverified", claimStatus: "evaluated", retryRounds: 0 },
  ],
  50,
  "scored",
);

// ── Scenario 5: Mixed — from the formula doc example ──────────────────────────
// Claim 1: confirmed, 0 retries   → 1.0
// Claim 2: confirmed, 1 retry     → 1.0 - 0.2 = 0.8
// Claim 3: unverified, 0 retries  → 0.5
// Total = 2.3 / 3.0 × 100 = 76.67 → 77
runScenario(
  "Mixed (formula doc example: confirmed + confirmed-with-retry + unverified)",
  [
    { claimId: "c1", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c2", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 1 },
    { claimId: "c3", verdict: "unverified", claimStatus: "evaluated", retryRounds: 0 },
  ],
  77,
  "scored",
);

// ── Scenario 6: Retry-exhausted counts as contradicted ────────────────────────
// Claim 1: confirmed, 0 retries       → 1.0
// Claim 2: retry_exhausted (3 rounds) → 0.0 (not 0.5 unverified)
// Total = 1.0 / 2.0 × 100 = 50
runScenario(
  "retry_exhausted counts as 0, not as unverified",
  [
    { claimId: "c1", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 },
    { claimId: "c2", verdict: "contradicted", claimStatus: "retry_exhausted", retryRounds: 3 },
  ],
  50,
  "scored",
);

// ── Scenario 7: Retry penalty floors at zero (no negative scores per claim) ───
// Claim: confirmed after 6 retries → penalty = 6 × 0.2 = 1.2, capped to base 1.0 → 0
// Score = 0 / 1 × 100 = 0
runScenario(
  "Retry penalty is capped at the base weight (no per-claim negative points)",
  [{ claimId: "c1", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 6 }],
  0,
  "scored",
);

// ── Scenario 8: Single confirmed claim, no retries ────────────────────────────
runScenario(
  "Single confirmed claim",
  [{ claimId: "c1", verdict: "confirmed", claimStatus: "evaluated", retryRounds: 0 }],
  100,
  "scored",
);

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${"─".repeat(50)}`);
console.log(`Tests passed: ${passed}   Tests failed: ${failed}`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All trust score tests passed! ✓");
}
