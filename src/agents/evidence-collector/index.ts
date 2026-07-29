import { prisma } from "@/src/lib/db/client";
import {
  EvidenceBundle,
  DiffEvidence,
  TestEvidence,
  CoverageEvidence,
  StaticAnalysisEvidence,
} from "@/src/types/evidence-bundle";

export async function collectEvidenceForClaim(claimId: string): Promise<EvidenceBundle> {
  const claim = await prisma.claim.findUniqueOrThrow({
    where: { id: claimId },
    include: {
      pullRequest: {
        include: {
          fileChanges: true,
        },
      },
      verificationPlans: {
        include: {
          checks: {
            include: {
              verificationRuns: {
                orderBy: { createdAt: "desc" },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  let filesImplicated: string[] = [];
  if (Array.isArray(claim.filesImplicated)) {
    filesImplicated = claim.filesImplicated as string[];
  }

  // 1. Collect Diff Evidence
  const diffEvidence: DiffEvidence[] = [];
  for (const fc of claim.pullRequest.fileChanges) {
    if (filesImplicated.includes(fc.path)) {
      diffEvidence.push({
        path: fc.path,
        status: fc.status,
        additions: fc.additions,
        deletions: fc.deletions,
      });
    }
  }

  // Collect Checks Evidence
  const testEvidence: TestEvidence[] = [];
  const coverageEvidence: CoverageEvidence[] = [];
  const staticAnalysisEvidence: StaticAnalysisEvidence[] = [];

  let hasExecutedChecks = false;

  for (const plan of claim.verificationPlans) {
    for (const check of plan.checks) {
      // If check has no runs, or latest run didn't execute, skip
      const latestRun = check.verificationRuns[0];
      if (!latestRun) continue;

      if (latestRun.status.startsWith("executed_") || check.status === "completed") {
        hasExecutedChecks = true;
      }

      if (check.type === "test") {
        if (check.passedCount !== null && check.failedCount !== null) {
          testEvidence.push({
            target: check.target,
            passedCount: check.passedCount,
            failedCount: check.failedCount,
            failingTestNames: Array.isArray(check.failingTestNames)
              ? (check.failingTestNames as string[])
              : [],
          });
        }
      } else if (check.type === "coverage") {
        if (check.coveragePercentages && typeof check.coveragePercentages === "object") {
          const rawPct = check.coveragePercentages as Record<string, number>;
          const filteredPct: Record<string, number> = {};

          for (const file of filesImplicated) {
            if (rawPct[file] !== undefined) {
              filteredPct[file] = rawPct[file];
            }
          }

          if (Object.keys(filteredPct).length > 0) {
            coverageEvidence.push({
              target: check.target,
              percentages: filteredPct,
            });
          }
        }
      } else if (check.type === "static-analysis") {
        if (Array.isArray(check.lintIssues)) {
          const rawIssues = check.lintIssues as Array<{
            file: string;
            line: number;
            rule: string;
            severity: string;
          }>;
          const filteredIssues = rawIssues.filter((issue) => filesImplicated.includes(issue.file));

          if (filteredIssues.length > 0) {
            staticAnalysisEvidence.push({
              target: check.target,
              issues: filteredIssues,
            });
          }
        }
      }
    }
  }

  const hasAnyEvidence = diffEvidence.length > 0 || hasExecutedChecks;
  const status = hasAnyEvidence ? "has_evidence" : "no_evidence";

  return {
    claimId: claim.id,
    status,
    filesImplicated,
    diffEvidence,
    testEvidence,
    coverageEvidence,
    staticAnalysisEvidence,
  };
}
