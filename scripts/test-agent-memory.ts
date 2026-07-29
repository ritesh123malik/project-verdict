/**
 * Unit & Integration tests for Agent Memory (Prompt 39).
 *
 * Verifies:
 * 1. getRetryContext returns correctly ordered attempts for a claim.
 * 2. getRetryContext on a claim with no prior retries returns hasContext: false without throwing.
 * 3. Cross-claim isolation: Claim A's context never includes Claim B's data.
 * 4. Graceful degradation: DB errors degrade to empty context instead of throwing.
 * 5. getClaimEvaluationHistory returns prior verdict history for post-retry evaluation.
 */

import "dotenv/config";
import { prisma } from "../src/lib/db/client";
import {
  getRetryContext,
  formatRetryContextForPrompt,
} from "../src/lib/pipeline/context/retry-context";
import {
  getClaimEvaluationHistory,
  formatEvaluationHistoryForPrompt,
} from "../src/lib/pipeline/context/pipeline-history";
import { buildFixRequestPrompt } from "../src/agents/retry-agent/prompt";
import { buildEvaluationPrompt } from "../src/agents/evaluation-engine/prompt";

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
  console.log("\n=== Testing Agent Memory (Prompt 39) ===");

  const originalFindMany = prisma.retryAttempt.findMany;
  const originalFindUniqueClaim = prisma.claim.findUnique;

  try {
    // ── Test 1: No prior retries returns hasContext: false ───────────────────
    console.log("\n[SCENARIO 1] Claim with no prior retries");
    // @ts-ignore
    prisma.retryAttempt.findMany = async () => [];

    const emptyContext = await getRetryContext("claim-1");
    assert("hasContext is false for fresh claim", emptyContext.hasContext === false);
    assert("priorAttempts is empty array", emptyContext.priorAttempts.length === 0);
    assert("formatted string is empty", formatRetryContextForPrompt(emptyContext) === "");

    // ── Test 2: Multi-round retry history ordering & content ────────────────
    console.log("\n[SCENARIO 2] Multi-round retry history context assembly");
    const mockDbAttempts = [
      {
        id: "att-1",
        claimId: "claim-A",
        roundNumber: 1,
        fixRequest: { failureDescription: "Test A failed", suggestedScope: "src/a.ts" },
        codexFixAttempt: {
          diffProduced: "diff --git a/src/a.ts...",
          applied: true,
          applyError: null,
        },
      },
      {
        id: "att-2",
        claimId: "claim-A",
        roundNumber: 2,
        fixRequest: {
          failureDescription: "Test A still failed",
          suggestedScope: "src/a.ts line 42",
        },
        codexFixAttempt: {
          diffProduced: "diff --git a/src/a.ts...",
          applied: false,
          applyError: "patch conflict",
        },
      },
    ];

    // @ts-ignore
    prisma.retryAttempt.findMany = async ({ where }: any) => {
      return mockDbAttempts.filter((a) => a.claimId === where.claimId);
    };

    const claimAContext = await getRetryContext("claim-A");
    assert("hasContext is true", claimAContext.hasContext === true);
    assert("retrieved 2 attempts", claimAContext.priorAttempts.length === 2);
    assert("round 1 is first", claimAContext.priorAttempts[0]?.roundNumber === 1);
    assert("round 2 is second", claimAContext.priorAttempts[1]?.roundNumber === 2);
    assert("captures apply error", claimAContext.priorAttempts[1]?.applyError === "patch conflict");

    const formattedPromptStr = formatRetryContextForPrompt(claimAContext);
    assert("includes header in prompt", formattedPromptStr.includes("PRIOR RETRY HISTORY"));
    assert("includes Round 1 details", formattedPromptStr.includes("Round 1:"));
    assert("includes Round 2 details", formattedPromptStr.includes("Round 2:"));
    assert(
      "includes warning to agent",
      formattedPromptStr.includes("Do NOT repeat the same scope"),
    );

    // ── Test 3: Cross-claim isolation ────────────────────────────────────────
    console.log("\n[SCENARIO 3] Cross-claim isolation");
    // Querying claim-B should NOT receive claim-A's attempts even if both are in DB
    const claimBContext = await getRetryContext("claim-B");
    assert("claim-B hasContext is false", claimBContext.hasContext === false);
    assert("claim-B attempts count is 0", claimBContext.priorAttempts.length === 0);

    // ── Test 4: Graceful degradation on DB error ────────────────────────────
    console.log("\n[SCENARIO 4] Graceful degradation on DB failure");
    // @ts-ignore
    prisma.retryAttempt.findMany = async () => {
      throw new Error("DB connection dropped");
    };

    const errorDegradedContext = await getRetryContext("claim-error");
    assert("does not throw on error", true);
    assert("degrades to hasContext: false", errorDegradedContext.hasContext === false);
    assert(
      "priorAttempts is empty array on error",
      errorDegradedContext.priorAttempts.length === 0,
    );

    // ── Test 5: Claim Evaluation History for post-retry evaluation ─────────
    console.log("\n[SCENARIO 5] Post-retry Evaluation History");
    // @ts-ignore
    prisma.claim.findUnique = async ({ where }: any) => {
      if (where.id === "claim-post-retry") {
        return {
          id: "claim-post-retry",
          text: "Adds robust input validation",
          verdict: {
            verdict: "contradicted",
            confidence: 0.9,
            explanation: "Fails input validation edge cases in src/validator.ts",
            createdAt: new Date(),
          },
          retryAttempts: [{}, {}], // 2 attempts
        };
      }
      return null;
    };

    const evalHistory = await getClaimEvaluationHistory("claim-post-retry");
    assert("isPostRetry is true", evalHistory.isPostRetry === true);
    assert("roundNumber is 2", evalHistory.roundNumber === 2);
    assert("priorVerdicts contains 1 previous verdict", evalHistory.priorVerdicts.length === 1);
    assert(
      "previous verdict was contradicted",
      evalHistory.priorVerdicts[0]?.verdict === "contradicted",
    );

    const evalPromptStr = formatEvaluationHistoryForPrompt(evalHistory);
    assert(
      "includes POST-RETRY EVALUATION CONTEXT header",
      evalPromptStr.includes("POST-RETRY EVALUATION CONTEXT"),
    );
    assert("mentions Round 2", evalPromptStr.includes("Round 2"));
    assert(
      "includes prior explanation",
      evalPromptStr.includes("Fails input validation edge cases"),
    );

    // ── Test 6: Prompt integration verification ────────────────────────────
    console.log("\n[SCENARIO 6] Agent Prompt Integration");
    const retryPromptMessages = buildFixRequestPrompt(
      "Adds robust input validation",
      { verdict: "contradicted", explanation: "Fails edge case", evidenceReferences: [] },
      {
        claimId: "claim-A",
        status: "has_evidence",
        filesImplicated: [],
        diffEvidence: [],
        testEvidence: [],
        coverageEvidence: [],
        staticAnalysisEvidence: [],
      },
      claimAContext,
    );

    const userContent = retryPromptMessages[1]?.content as string;
    assert(
      "Retry prompt message incorporates prior context",
      userContent.includes("PRIOR RETRY HISTORY"),
    );
  } finally {
    prisma.retryAttempt.findMany = originalFindMany;
    prisma.claim.findUnique = originalFindUniqueClaim;
  }

  console.log(`\n${"─".repeat(50)}`);
  console.log(`Tests passed: ${passed}   Tests failed: ${failed}`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("All Agent Memory tests passed! ✓");
  }
}

runTests();
