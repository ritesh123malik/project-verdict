import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

export interface RetryItem {
  id: string;
  roundNumber: number;
  codexFixAttempt?: {
    diffProduced: string;
    filesModified: any;
    applied: boolean;
    applyError?: string | null;
  } | null;
}

interface RetrySummaryProps {
  pipelineRunId: string;
  retries?: RetryItem[];
}

export function RetrySummary({ pipelineRunId, retries = [] }: RetrySummaryProps) {
  if (!retries || retries.length === 0) {
    return (
      <EmptyState
        icon="🔄"
        heading="No Retry Invocations Required"
        body="All claims passed initial verification — no Codex retry rounds were triggered."
      />
    );
  }

  return (
    <div className="space-y-md font-body">
      <div className="space-y-sm">
        {retries.map((r) => {
          const diff = r.codexFixAttempt?.diffProduced || "";
          const applied = r.codexFixAttempt?.applied;

          return (
            <div key={r.id} className="bg-soft-cloud p-lg border border-hairline space-y-md">
              <div className="flex items-center justify-between">
                <span className="text-body-strong text-ink uppercase font-ui">
                  Round #{r.roundNumber} Codex Fix Invocation
                </span>
                <Badge variant={applied ? "success" : "sale"} className="uppercase">
                  {applied ? "Patch Applied" : "Patch Failed"}
                </Badge>
              </div>

              {diff && (
                <div className="bg-canvas p-md border border-hairline overflow-x-auto font-mono text-caption-sm text-ink max-h-[160px]">
                  <pre>
                    {diff.substring(0, 300)}
                    {diff.length > 300 ? "\n... [truncated]" : ""}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-xs flex justify-end">
        <Link
          href={`/dashboard/runs/${pipelineRunId}/retries`}
          className="text-body-strong text-ink hover:underline font-ui text-caption-md"
        >
          Open Retry Inspector &rarr;
        </Link>
      </div>
    </div>
  );
}
