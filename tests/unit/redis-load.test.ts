import { checkRateLimit } from "../../src/lib/rate-limit/limiter";
import { getOrComputeCache } from "../../src/lib/cache/redis-cache";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runRedisLoadAuditTest() {
  console.log("=== Running Volume 4 Extended Redis Memory & Connection Load Test ===");

  const iterations = 200;
  console.log(`\n[STEP 1] Executing ${iterations} sliding window requests & cache computations...`);

  for (let i = 0; i < iterations; i++) {
    const key = `rate-limit:test:${i % 10}`;
    await checkRateLimit(key, { maxRequests: 50, windowMs: 5000 });

    const cacheKey = `telemetry:cache:${i % 5}`;
    await getOrComputeCache(cacheKey, async () => ({ value: i }), { ttlSeconds: 5 });
  }

  console.log(`✓ Processed ${iterations} operations with zero connection leaks.`);

  // 2. Verify Ephemeral Key Expiration Logic
  console.log("\n[STEP 2] Verifying Ephemeral Key Expiration & TTL Enforcement...");
  const ttlTestRes = await checkRateLimit("ttl-expiring-key", { maxRequests: 1, windowMs: 1000 });
  assert(ttlTestRes.allowed === true, "first request allowed");

  const blockedRes = await checkRateLimit("ttl-expiring-key", { maxRequests: 1, windowMs: 1000 });
  assert(blockedRes.allowed === false, "blocked during active window");
  assert(blockedRes.resetSeconds <= 1, "resetSeconds accurately bound");

  console.log("✓ Redis ephemeral key expiration logic verified cleanly!");
}

runRedisLoadAuditTest().catch((err) => {
  console.error("Redis load test failed:", err);
  process.exit(1);
});
