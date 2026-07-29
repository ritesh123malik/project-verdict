import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

/**
 * RetryContext — the structured prior-attempt history for a single claim.
 *
 * Assembled from Postgres relational data, never from a vector store.
 * See docs/backend/agent-memory.md for the architecture rationale.
 */
export interface PriorAttempt {
  roundNumber: number;
  fixRequest: {
    failureDescription: string;
    suggestedScope: string;
  };
  codexDiffSummary?: string | undefined;
  diffApplied: boolean;
  applyError?: string | undefined;
}

export interface RetryContext {
  claimId: string;
  priorAttempts: PriorAttempt[];
  hasContext: boolean;
}

/**
 * Assembles structured retry context for a claim.
 *
 * Returns at most the last `maxRounds` rounds (default: 3, matching the cap)
 * ordered oldest-first so the agent can see the progression of attempts.
 *
 * Degrades gracefully — returns { hasContext: false } on any query failure
 * so the pipeline is never blocked by a memory-layer error.
 */
export async function getRetryContext(
  claimId: string,
  maxRounds: number = 3,
): Promise<RetryContext> {
  try {
    const attempts = await prisma.retryAttempt.findMany({
      where: { claimId },
      orderBy: { roundNumber: "asc" },
      take: maxRounds,
      include: {
        codexFixAttempt: {
          select: {
            diffProduced: true,
            applied: true,
            applyError: true,
          },
        },
      },
    });

    if (attempts.length === 0) {
      return { claimId, priorAttempts: [], hasContext: false };
    }

    const priorAttempts: PriorAttempt[] = attempts.map((attempt) => {
      const fixReq = attempt.fixRequest as { failureDescription?: string; suggestedScope?: string };
      return {
        roundNumber: attempt.roundNumber,
        fixRequest: {
          failureDescription: fixReq.failureDescription ?? "(unknown)",
          suggestedScope: fixReq.suggestedScope ?? "(unknown)",
        },
        codexDiffSummary: attempt.codexFixAttempt?.diffProduced
          ? attempt.codexFixAttempt.diffProduced.slice(0, 500) +
            (attempt.codexFixAttempt.diffProduced.length > 500 ? "\n... [truncated]" : "")
          : undefined,
        diffApplied: attempt.codexFixAttempt?.applied ?? false,
        applyError: attempt.codexFixAttempt?.applyError ?? undefined,
      };
    });

    return { claimId, priorAttempts, hasContext: true };
  } catch (err: unknown) {
    // Graceful degradation — never block the pipeline on a memory read failure
    logger.warn("retry-context", "Failed to assemble retry context, degrading to empty", {
      claimId,
      error: err.message,
    });
    return { claimId, priorAttempts: [], hasContext: false };
  }
}

/**
 * Formats retry context into a compact prompt-safe string.
 * Returns empty string if there is no context.
 */
export function formatRetryContextForPrompt(ctx: RetryContext): string {
  if (!ctx.hasContext || ctx.priorAttempts.length === 0) return "";

  const lines: string[] = [
    `\n--- PRIOR RETRY HISTORY (${ctx.priorAttempts.length} round(s) before this) ---`,
    "The following fixes have already been attempted and FAILED. Do NOT repeat the same scope or approach.",
    "",
  ];

  for (const attempt of ctx.priorAttempts) {
    lines.push(`Round ${attempt.roundNumber}:`);
    lines.push(`  Failure described: ${attempt.fixRequest.failureDescription}`);
    lines.push(`  Scope tried: ${attempt.fixRequest.suggestedScope}`);
    if (attempt.codexDiffSummary) {
      lines.push(`  Diff produced (excerpt):\n${attempt.codexDiffSummary}`);
    } else {
      lines.push(`  No diff was produced (invocation failed or no changes made)`);
    }
    if (!attempt.diffApplied) {
      lines.push(
        `  Result: Diff did NOT apply cleanly${attempt.applyError ? ` — ${attempt.applyError}` : ""}`,
      );
    } else {
      lines.push(`  Result: Diff applied but re-verification still failed`);
    }
    lines.push("");
  }

  lines.push("--- END PRIOR RETRY HISTORY ---");
  return lines.join("\n");
}
