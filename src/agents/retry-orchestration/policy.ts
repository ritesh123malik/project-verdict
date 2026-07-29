export const MAX_RETRY_ROUNDS = 3;

export function shouldRetryClaim(currentRounds: number): {
  canRetry: boolean;
  isExhausted: boolean;
} {
  if (currentRounds >= MAX_RETRY_ROUNDS) {
    return { canRetry: false, isExhausted: true };
  }
  return { canRetry: true, isExhausted: false };
}
