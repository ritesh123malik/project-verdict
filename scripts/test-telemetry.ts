/**
 * Unit & Integration tests for Telemetry & Observability Aggregations (Prompt 43).
 *
 * Verifies:
 * 1. Token cost calculation against per-model pricing rates.
 * 2. Pipeline cost breakdown calculation.
 * 3. Stage timing deltas derived from state transitions.
 * 4. Retry effectiveness rate calculation against a known true multi-claim scenario.
 * 5. Graceful degradation on partial / missing pipeline data.
 */

import "dotenv/config";
import { prisma } from "../src/lib/db/client";
import {
  calculateCostForTokens,
  calculatePipelineCost,
  getStageTiming,
  getRetryEffectiveness,
} from "../src/lib/telemetry/aggregations";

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

async function runTests() {
  console.log("\n=== Testing Telemetry & Observability Aggregations (Prompt 43) ===");

  // ── Test 1: Token Pricing Function ─────────────────────────────────────────
  console.log("\n[SCENARIO 1] Per-Model Token Cost Computation");

  // 1,000,000 prompt tokens (2.50$) + 1,000,000 completion tokens (10.00$) = 12.50$
  const costGpt4o = calculateCostForTokens("gpt-4o-2024-08-06", 1_000_000, 1_000_000);
  assert("GPT-4o 1M/1M tokens cost === $12.5", costGpt4o === 12.5);

  // 1,000,000 Groq input (0.59$) + 1,000,000 Groq output (0.79$) = 1.38$
  const costGroq = calculateCostForTokens("llama-3.3-70b-versatile", 1_000_000, 1_000_000);
  assert("Groq Llama-3.3 1M/1M tokens cost === $1.38", costGroq === 1.38);

  // ── Test 2: Retry Effectiveness Calculation (Known True Scenario) ────────
  console.log("\n[SCENARIO 2] Retry Effectiveness Calculation (Known Rate: 66.67%)");

  const originalFindManyClaims = prisma.claim.findMany;

  try {
    // Mock 3 claims that triggered retries: 2 confirmed, 1 contradicted
    // Expected effectiveness: (2 / 3) * 100 = 66.67%
    // @ts-ignore
    prisma.claim.findMany = async () => [
      {
        id: "claim-1",
        category: "bugfix",
        verdict: { verdict: "confirmed" },
        retryAttempts: [{}, {}],
      },
      {
        id: "claim-2",
        category: "bugfix",
        verdict: { verdict: "confirmed" },
        retryAttempts: [{}],
      },
      {
        id: "claim-3",
        category: "performance",
        verdict: { verdict: "contradicted" },
        retryAttempts: [{}, {}, {}],
      },
    ];

    const report = await getRetryEffectiveness();
    assert("totalClaimsWithRetry === 3", report.totalClaimsWithRetry === 3);
    assert("successfulFixes === 2", report.successfulFixes === 2);
    assert("retryEffectivenessRate === 66.67%", report.retryEffectivenessRate === 66.67);
    assert("breakdownByCategory has 2 categories", report.breakdownByCategory.length === 2);

    const bugfixCategory = report.breakdownByCategory.find((c) => c.category === "bugfix");
    assert("bugfix effectiveness rate === 100%", bugfixCategory?.effectivenessRate === 100);
  } finally {
    prisma.claim.findMany = originalFindManyClaims;
  }

  // ── Test 3: Stage Timing Derivation ───────────────────────────────────────
  console.log("\n[SCENARIO 3] Stage Timing Derivation from State Transitions");

  const originalFindUniqueRun = prisma.pipelineRun.findUnique;

  try {
    const t0 = new Date("2026-07-27T10:00:00.000Z");
    const t1 = new Date("2026-07-27T10:00:05.000Z"); // +5s
    const t2 = new Date("2026-07-27T10:00:15.000Z"); // +10s

    // @ts-ignore
    prisma.pipelineRun.findUnique = async () => ({
      id: "run-timing-1",
      status: "complete",
      createdAt: t0,
      updatedAt: t2,
      stateTransitions: [
        { fromState: "received", toState: "parsing", createdAt: t0 },
        { fromState: "parsing", toState: "claims_extracted", createdAt: t1 },
        { fromState: "claims_extracted", toState: "complete", createdAt: t2 },
      ],
    });

    const timingReport = await getStageTiming("run-timing-1");
    assert("totalDurationMs === 15000ms", timingReport.totalDurationMs === 15000);
    assert("stages count === 2", timingReport.stages.length === 2);
    assert("parsing duration === 5000ms", timingReport.stages[0]?.durationMs === 5000);
    assert("claims_extracted duration === 10000ms", timingReport.stages[1]?.durationMs === 10000);
    assert("isPartial is false for complete run", timingReport.isPartial === false);
  } finally {
    prisma.pipelineRun.findUnique = originalFindUniqueRun;
  }

  // ── Test 4: Graceful Degradation on Missing Run ───────────────────────────
  console.log("\n[SCENARIO 4] Graceful Degradation on Missing Data");

  // @ts-ignore
  prisma.pipelineRun.findUnique = async () => null;

  const missingCost = await calculatePipelineCost("non-existent-run");
  assert("returns totalCostUsd 0 for missing run", missingCost.totalCostUsd === 0);
  assert("isPartial is true for missing run", missingCost.isPartial === true);

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(50)}`);
  console.log(`Tests passed: ${passed}   Tests failed: ${failed}`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("All Telemetry tests passed! ✓");
  }
}

runTests();
