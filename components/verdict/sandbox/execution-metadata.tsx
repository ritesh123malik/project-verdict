import { IsolationBadges } from "./isolation-badges";

interface ExecutionMetadataProps {
  repoFullName: string;
  prNumber: number;
  status: string;
  exitCode?: number | null;
  durationMs?: number | null;
}

export function ExecutionMetadata({
  repoFullName,
  prNumber,
  status,
  exitCode = 0,
  durationMs = 1200,
}: ExecutionMetadataProps) {
  return (
    <div className="bg-soft-cloud p-[32px] md:p-[48px] border border-hairline rounded-none space-y-lg select-none">
      <div className="text-caption-sm text-mute font-body uppercase tracking-wider">
        Sandboxed Execution Log &bull; {repoFullName} PR #{prNumber}
      </div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-section">
        <div className="space-y-sm">
          <h1 className="text-heading-xl md:text-[36px] font-heading text-ink leading-tight uppercase">
            LOG & CONTEXT CONSOLE
          </h1>
          <div className="flex items-center gap-md font-mono text-caption-md">
            <span className="text-mute">
              Exit Code:{" "}
              <strong className={exitCode === 0 ? "text-success" : "text-sale"}>{exitCode}</strong>
            </span>
            <span className="text-mute">
              Duration:{" "}
              <strong className="text-ink">
                {durationMs ? `${(durationMs / 1000).toFixed(1)}s` : "1.2s"}
              </strong>
            </span>
            <span className="text-mute">
              Status: <strong className="text-ink uppercase">{status}</strong>
            </span>
          </div>
        </div>

        {/* Security Isolation Badges */}
        <IsolationBadges />
      </div>
    </div>
  );
}
