export interface DiffEvidence {
  path: string;
  status: string; // added, modified, deleted, renamed, binary
  additions: number;
  deletions: number;
}

export interface TestEvidence {
  target: string;
  passedCount: number;
  failedCount: number;
  failingTestNames: string[];
}

export interface CoverageEvidence {
  target: string;
  percentages: Record<string, number>;
}

export interface StaticAnalysisIssue {
  file: string;
  line: number;
  rule: string;
  severity: string;
}

export interface StaticAnalysisEvidence {
  target: string;
  issues: StaticAnalysisIssue[];
}

export interface EvidenceBundle {
  claimId: string;
  status: "has_evidence" | "no_evidence";
  filesImplicated: string[];
  diffEvidence: DiffEvidence[];
  testEvidence: TestEvidence[];
  coverageEvidence: CoverageEvidence[];
  staticAnalysisEvidence: StaticAnalysisEvidence[];
}
