/**
 * Trust Score formula constants.
 * The SINGLE source of truth for all scoring weights.
 * See docs/backend/trust-score-formula.md for the complete explanation.
 */

/** Points awarded for a fully confirmed claim (no retries needed). */
export const WEIGHT_CONFIRMED = 1.0;

/** Points awarded for an unverified claim (inconclusive evidence). */
export const WEIGHT_UNVERIFIED = 0.5;

/** Points awarded for a contradicted or retry-exhausted claim. */
export const WEIGHT_CONTRADICTED = 0.0;

/** Penalty deducted per retry round a claim required before confirmation. */
export const RETRY_PENALTY_PER_ROUND = 0.2;

/** Scale factor: final score is expressed as an integer between 0 and 100. */
export const SCORE_SCALE = 100;

/**
 * Sentinel value returned when a PR has no extractable claims to verify.
 * Use this to distinguish from a genuine 0% score (all claims contradicted).
 */
export const SCORE_NO_CLAIMS = -1;
