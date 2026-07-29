export interface TestResult {
  passedCount: number;
  failedCount: number;
  failingTestNames: string[];
  durationMs: number;
}

export type TestRunner = "jest" | "vitest" | "pytest" | null;
