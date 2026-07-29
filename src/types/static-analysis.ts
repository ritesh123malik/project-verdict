export interface StaticAnalysisIssue {
  file: string;
  line: number;
  rule: string;
  severity: "error" | "warning";
}

export interface StaticAnalysisResult {
  errorCount: number;
  warningCount: number;
  issues: StaticAnalysisIssue[];
}

export type StaticAnalysisRunner = "eslint" | "flake8" | null;
