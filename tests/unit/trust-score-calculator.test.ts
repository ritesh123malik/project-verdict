import { calculateTrustScore, ClaimSummary } from "../../src/lib/trust-score/calculator";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

console.log("=== Running Unit Test: Trust Score Calculator ===");

const c1: ClaimSummary[] = [
  { claimId: "c1", verdict: "confirmed", claimStatus: "verified", retryRounds: 0 },
  { claimId: "c2", verdict: "confirmed", claimStatus: "verified", retryRounds: 0 },
];
assert(calculateTrustScore(c1).score === 100, "100 score for confirmed claims");

const c2: ClaimSummary[] = [
  { claimId: "c1", verdict: "confirmed", claimStatus: "verified", retryRounds: 1 },
  { claimId: "c2", verdict: "confirmed", claimStatus: "verified", retryRounds: 0 },
];
// (0.80 + 1.00) / 2 = 1.80 / 2 = 0.90 => 90
assert(calculateTrustScore(c2).score === 90, "90 score for 1 retry round penalty");

const c3: ClaimSummary[] = [
  { claimId: "c1", verdict: "confirmed", claimStatus: "verified", retryRounds: 0 },
  { claimId: "c2", verdict: "contradicted", claimStatus: "failed", retryRounds: 1 },
  { claimId: "c3", verdict: null, claimStatus: "retry_exhausted", retryRounds: 3 },
];
assert(calculateTrustScore(c3).score === 33, "33 score for contradicted/exhausted mix");

assert(
  calculateTrustScore([]).score === -1,
  "returns -1 (SCORE_NO_CLAIMS) sentinel for empty claims",
);

console.log("✓ All Trust Score Calculator unit tests passed!");
