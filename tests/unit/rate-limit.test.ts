import { checkRateLimit, createRateLimitResponse } from "../../src/lib/rate-limit/limiter";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runRateLimiterTest() {
  console.log("=== Running Volume 4 Rate Limiting & Throttling Burst Test ===");

  const testKey = `test-client-burst-${Math.random().toString(36).substring(7)}`;
  const config = { maxRequests: 5, windowMs: 10000 };

  console.log(`\n[STEP 1] Executing initial allowed burst of ${config.maxRequests} requests...`);
  for (let i = 1; i <= config.maxRequests; i++) {
    const res = await checkRateLimit(testKey, config);
    assert(res.allowed === true, `request ${i} allowed`);
    assert(res.remaining === config.maxRequests - i, `remaining matches expected count`);
  }
  console.log(`✓ All ${config.maxRequests} initial requests allowed successfully.`);

  console.log("\n[STEP 2] Executing 6th request exceeding limit...");
  const throttledRes = await checkRateLimit(testKey, config);
  assert(throttledRes.allowed === false, "6th request blocked with allowed=false");
  assert(throttledRes.remaining === 0, "remaining is 0");
  assert(throttledRes.resetSeconds > 0, "resetSeconds > 0");
  console.log(
    `✓ 6th request correctly throttled with resetSeconds = ${throttledRes.resetSeconds}.`,
  );

  console.log("\n[STEP 3] Testing 429 Retry-After response creation...");
  const httpResponse = createRateLimitResponse(throttledRes.resetSeconds);
  assert(httpResponse.status === 429, "HTTP status is 429");
  assert(
    httpResponse.headers.get("Retry-After") === String(throttledRes.resetSeconds),
    "Retry-After header present",
  );
  console.log("✓ HTTP 429 response generation & Retry-After header verified.");

  console.log("\n✓ ALL RATE LIMITING BURST TESTS PASSED CLEANLY!");
}

runRateLimiterTest().catch((err) => {
  console.error("Rate limit test failed:", err);
  process.exit(1);
});
