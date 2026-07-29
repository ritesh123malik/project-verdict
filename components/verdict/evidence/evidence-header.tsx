interface EvidenceHeaderProps {
  repoFullName: string;
  prNumber: number;
  totalChecks: number;
  passedCount: number;
  failedCount: number;
}

export function EvidenceHeader({
  repoFullName,
  prNumber,
  totalChecks,
  passedCount,
  failedCount,
}: EvidenceHeaderProps) {
  return (
    <div className="bg-soft-cloud p-[32px] md:p-[48px] border border-hairline rounded-none space-y-lg select-none">
      <div className="text-caption-sm text-mute font-body uppercase tracking-wider">
        Empirical Evidence Trail &bull; {repoFullName} PR #{prNumber}
      </div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-section">
        <h1 className="text-heading-xl md:text-[36px] font-heading text-ink leading-tight uppercase">
          SANDBOXED TEST EXECUTION EVIDENCE
        </h1>

        {/* Overview Stat Cards */}
        <div className="flex items-center gap-md shrink-0">
          <div className="bg-canvas p-md border border-hairline text-center min-w-[100px]">
            <div className="text-caption-sm text-mute uppercase font-ui">Passed</div>
            <div className="text-heading-lg font-heading text-success">{passedCount}</div>
          </div>
          <div className="bg-canvas p-md border border-hairline text-center min-w-[100px]">
            <div className="text-caption-sm text-mute uppercase font-ui">Failed</div>
            <div
              className={`text-heading-lg font-heading ${failedCount > 0 ? "text-sale" : "text-ink"}`}
            >
              {failedCount}
            </div>
          </div>
          <div className="bg-canvas p-md border border-hairline text-center min-w-[100px]">
            <div className="text-caption-sm text-mute uppercase font-ui">Total Checks</div>
            <div className="text-heading-lg font-heading text-ink">{totalChecks}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
