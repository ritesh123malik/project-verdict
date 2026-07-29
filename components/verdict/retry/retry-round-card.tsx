import { ResultBadge } from "./result-badge";
import { FixRequestSummary } from "./fix-request-summary";
import { CodexDiffViewer } from "./codex-diff-viewer";

export interface RetryRoundItem {
  id: string;
  roundNumber: number;
  claimText?: string;
  fixRequest: any;
  resultingVerdict?: string;
  createdAt: string | Date;
  codexFixAttempt?: {
    diffProduced: string;
    filesModified: any;
    applied: boolean;
    applyError?: string | null;
  } | null;
}

interface RetryRoundCardProps {
  retry: RetryRoundItem;
  repoFullName?: string;
  prNumber?: number;
}

export function RetryRoundCard({ retry, repoFullName, prNumber }: RetryRoundCardProps) {
  const formattedTime = new Date(retry.createdAt).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const applied = retry.codexFixAttempt?.applied ?? true;
  const status = retry.resultingVerdict || "contradicted";

  return (
    <div className="bg-soft-cloud p-lg md:p-xl border border-hairline rounded-none space-y-lg font-body">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm border-b border-hairline pb-md">
        <div>
          <h3 className="text-heading-md font-heading text-ink uppercase tracking-tight">
            ROUND #{retry.roundNumber} &bull; CODEX AUTONOMOUS REPAIR
          </h3>
          <span className="text-caption-sm text-mute font-mono">Timestamp: {formattedTime}</span>
        </div>

        <ResultBadge status={status} applied={applied} />
      </div>

      {/* Fix Request Summary */}
      <FixRequestSummary claimText={retry.claimText} fixRequest={retry.fixRequest} />

      {/* Codex Diff Viewer */}
      <CodexDiffViewer
        diffProduced={retry.codexFixAttempt?.diffProduced || ""}
        roundNumber={retry.roundNumber}
        githubUrl={
          repoFullName && prNumber
            ? `https://github.com/${repoFullName}/pull/${prNumber}/files`
            : undefined
        }
      />
    </div>
  );
}
