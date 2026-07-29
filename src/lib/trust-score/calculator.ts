import {
  WEIGHT_CONFIRMED,
  WEIGHT_UNVERIFIED,
  WEIGHT_CONTRADICTED,
  RETRY_PENALTY_PER_ROUND,
  SCORE_SCALE,
  SCORE_NO_CLAIMS,
} from "./formula";

export interface ClaimSummary {
  claimId: string;
  verdict: "confirmed" | "contradicted" | "unverified" | null;
  claimStatus: string; // includes "retry_exhausted"
  retryRounds: number;
}

export interface ClaimBreakdown {
  claimId: string;
  baseWeight: number;
  retryPenalty: number;
  achievedPoints: number;
}

export interface TrustScoreResult {
  score: number;
  status: "scored" | "no_claims_to_verify";
  breakdown: {
    claimCount: number;
    totalAchievedPoints: number;
    maxPossiblePoints: number;
    claims: ClaimBreakdown[];
  };
}

/**
 * Deterministically computes the TrustScore for a PipelineRun.
 *
 * Formula is documented in full in docs/backend/trust-score-formula.md.
 * This function is pure — no I/O, no AI, no side effects.
 */
export function calculateTrustScore(claims: ClaimSummary[]): TrustScoreResult {
  if (claims.length === 0) {
    return {
      score: SCORE_NO_CLAIMS,
      status: "no_claims_to_verify",
      breakdown: {
        claimCount: 0,
        totalAchievedPoints: 0,
        maxPossiblePoints: 0,
        claims: [],
      },
    };
  }

  const claimBreakdowns: ClaimBreakdown[] = claims.map((claim) => {
    // Retry-exhausted claims are treated as contradicted — no points.
    const isExhausted = claim.claimStatus === "retry_exhausted";

    let baseWeight: number;
    if (isExhausted || claim.verdict === "contradicted") {
      baseWeight = WEIGHT_CONTRADICTED;
    } else if (claim.verdict === "unverified") {
      baseWeight = WEIGHT_UNVERIFIED;
    } else {
      // confirmed (or null for confirmed without explicit final evaluation)
      baseWeight = WEIGHT_CONFIRMED;
    }

    // Apply retry penalty only if the claim was ultimately confirmed — if it
    // was contradicted anyway the score is already 0 so penalty is moot.
    const retryPenalty =
      baseWeight > 0 ? Math.min(claim.retryRounds * RETRY_PENALTY_PER_ROUND, baseWeight) : 0;

    const achievedPoints = Math.max(0, baseWeight - retryPenalty);

    return {
      claimId: claim.claimId,
      baseWeight,
      retryPenalty,
      achievedPoints,
    };
  });

  const totalAchievedPoints = claimBreakdowns.reduce((sum, c) => sum + c.achievedPoints, 0);
  const maxPossiblePoints = claims.length * WEIGHT_CONFIRMED;

  const rawScore = totalAchievedPoints / maxPossiblePoints;
  const score = Math.round(rawScore * SCORE_SCALE);

  return {
    score,
    status: "scored",
    breakdown: {
      claimCount: claims.length,
      totalAchievedPoints,
      maxPossiblePoints,
      claims: claimBreakdowns,
    },
  };
}
