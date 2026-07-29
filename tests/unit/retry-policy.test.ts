import { shouldRetryClaim, MAX_RETRY_ROUNDS } from "../../src/agents/retry-orchestration/policy";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

console.log("=== Running Unit Test: Retry Policy ===");

assert(MAX_RETRY_ROUNDS === 3, "MAX_RETRY_ROUNDS is 3");

const round0 = shouldRetryClaim(0);
assert(round0.canRetry === true && round0.isExhausted === false, "round 0 can retry");

const round2 = shouldRetryClaim(2);
assert(round2.canRetry === true && round2.isExhausted === false, "round 2 can retry");

const round3 = shouldRetryClaim(3);
assert(round3.canRetry === false && round3.isExhausted === true, "round 3 exhausted");

console.log("✓ All Retry Policy unit tests passed!");
