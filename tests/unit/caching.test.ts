import { getOrComputeCache, invalidateCacheKey } from "../../src/lib/cache/redis-cache";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runCachingTest() {
  console.log("=== Running Volume 4 Selective Caching & Non-Caching Verification ===");

  const key = `test-cache-key-${Math.random().toString(36).substring(7)}`;
  let computeCount = 0;

  const computeFn = async () => {
    computeCount++;
    return { cost: 42.5, items: ["step-1", "step-2"] };
  };

  // 1. Initial request -> Cache MISS
  console.log("\n[TEST 1] Initial Request (Cache MISS)");
  const res1 = await getOrComputeCache(key, computeFn, { ttlSeconds: 10 });
  assert(res1.isCached === false, "res1 is not cached");
  assert(res1.data.cost === 42.5, "res1 returns correct data");
  assert(computeCount === 1, "computeFn called once");
  console.log("✓ Cache MISS correctly computed and populated cache.");

  // 2. Second request -> Cache HIT
  console.log("\n[TEST 2] Second Request (Cache HIT)");
  const res2 = await getOrComputeCache(key, computeFn, { ttlSeconds: 10 });
  assert(res2.isCached === true, "res2 is cached");
  assert(res2.data.cost === 42.5, "res2 returns cached data");
  assert(computeCount === 1, "computeFn was NOT called again");
  console.log("✓ Cache HIT served data without executing underlying factory.");

  // 3. Manual Invalidation
  console.log("\n[TEST 3] Manual Invalidation");
  invalidateCacheKey(key);
  const res3 = await getOrComputeCache(key, computeFn, { ttlSeconds: 10 });
  assert(res3.isCached === false, "res3 is MISS after invalidation");
  assert(computeCount === 2, "computeFn called after invalidation");
  console.log("✓ Invalidation cleared cached key correctly.");

  console.log("\n✓ ALL CACHING & INVALIDATION VERIFICATIONS PASSED CLEANLY!");
}

runCachingTest().catch((err) => {
  console.error("Caching test failed:", err);
  process.exit(1);
});
