import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

/**
 * PipelineHistory — high-level summary of a PipelineRun's progression.
 *
 * Used by the Evaluation Engine when re-evaluating a claim after a Codex fix,
 * so it knows this is a post-retry evaluation, not a first-pass assessment.
 *
 * Assembled from Postgres, never from a vector store.
 * See docs/backend/agent-memory.md for architecture rationale.
 */
export interface ClaimPriorVerdict {
  verdict: string;
  confidence: number;
  explanation: string;
  evaluatedAt: Date;
}

export interface ClaimEvaluationHistory {
  claimId: string;
  claimText: string;
  isPostRetry: boolean;
  roundNumber: number; // 0 = first pass, >0 = post-retry
  priorVerdicts: ClaimPriorVerdict[];
}

/**
 * Assembles evaluation history for a specific claim within a pipeline run.
 *
 * On first-pass evaluation (no prior verdicts): returns isPostRetry=false,
 * priorVerdicts=[]. The Evaluation Engine behaves identically to before.
 *
 * On post-retry re-evaluation: returns the prior verdict(s) so the Evaluation
 * Engine sees what changed from round to round.
 *
 * Degrades gracefully — returns bare minimum context on any query failure.
 */
export async function getClaimEvaluationHistory(claimId: string): Promise<ClaimEvaluationHistory> {
  try {
    const claim = await prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        verdict: true,
        retryAttempts: {
          orderBy: { roundNumber: "asc" },
        },
      },
    });

    if (!claim) {
      return {
        claimId,
        claimText: "(unknown)",
        isPostRetry: false,
        roundNumber: 0,
        priorVerdicts: [],
      };
    }

    const roundNumber = claim.retryAttempts.length;

    // Build prior verdicts list — only the persisted verdict(s) from before this call
    const priorVerdicts: ClaimPriorVerdict[] = claim.verdict
      ? [
          {
            verdict: claim.verdict.verdict,
            confidence: claim.verdict.confidence,
            explanation: claim.verdict.explanation,
            evaluatedAt: claim.verdict.createdAt,
          },
        ]
      : [];

    return {
      claimId,
      claimText: claim.text,
      isPostRetry: roundNumber > 0,
      roundNumber,
      priorVerdicts,
    };
  } catch (err: unknown) {
    logger.warn(
      "pipeline-history",
      "Failed to assemble claim evaluation history, degrading to empty",
      {
        claimId,
        error: err.message,
      },
    );
    return {
      claimId,
      claimText: "(unknown)",
      isPostRetry: false,
      roundNumber: 0,
      priorVerdicts: [],
    };
  }
}

/**
 * Formats claim evaluation history into a compact prompt-safe string.
 * Returns empty string on first-pass evaluations (no prior context).
 */
export function formatEvaluationHistoryForPrompt(history: ClaimEvaluationHistory): string {
  if (!history.isPostRetry || history.priorVerdicts.length === 0) return "";

  const lines: string[] = [
    `\n--- POST-RETRY EVALUATION CONTEXT (Round ${history.roundNumber}) ---`,
    "This claim has previously been evaluated and a Codex fix was applied.",
    "The following were the PRIOR verdicts before the fix attempt:",
    "",
  ];

  for (const pv of history.priorVerdicts) {
    lines.push(`  Prior verdict: ${pv.verdict.toUpperCase()} (confidence: ${pv.confidence})`);
    lines.push(`  Prior explanation: ${pv.explanation}`);
    lines.push("");
  }

  lines.push("Re-evaluate strictly against the CURRENT EvidenceBundle.");
  lines.push(
    "The fix may have changed the test results, coverage, or code — judge the current evidence, not prior state.",
  );
  lines.push("--- END POST-RETRY CONTEXT ---");
  return lines.join("\n");
}
