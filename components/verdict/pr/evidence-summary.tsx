import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface EvidenceSummaryProps {
  pipelineRunId: string;
  checks?: Array<{
    id: string;
    type: string;
    target: string;
    passedCount?: number | null;
    failedCount?: number | null;
    failingTestNames?: any;
    status: string;
  }>;
}

export function EvidenceSummary({ pipelineRunId, checks = [] }: EvidenceSummaryProps) {
  if (!checks || checks.length === 0) {
    return (
      <EmptyState
        icon="🧪"
        heading="No Evidence Runs Recorded"
        body="Empirical evidence test runs will appear here after the pipeline executes."
      />
    );
  }

  const totalPassed = checks.reduce((acc, c) => acc + (c.passedCount || 0), 0);
  const totalFailed = checks.reduce((acc, c) => acc + (c.failedCount || 0), 0);

  return (
    <div className="space-y-md font-body">
      {/* Overview Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Passed Tests</div>
          <div className="text-heading-lg text-success font-heading">{totalPassed}</div>
        </div>
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Failed Tests</div>
          <div
            className={`text-heading-lg font-heading ${totalFailed > 0 ? "text-sale" : "text-ink"}`}
          >
            {totalFailed}
          </div>
        </div>
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Checks Executed</div>
          <div className="text-heading-lg text-ink font-heading">{checks.length}</div>
        </div>
      </div>

      {/* Check Items */}
      <div className="space-y-sm">
        {checks.map((c) => (
          <div
            key={c.id}
            className="bg-soft-cloud p-lg border border-hairline flex items-center justify-between"
          >
            <div className="space-y-xs">
              <span className="text-caption-sm bg-canvas border border-hairline px-xs py-[1px] font-ui uppercase">
                {c.type}
              </span>
              <div className="text-body-strong font-body text-ink">{c.target}</div>
            </div>
            <Badge
              variant={c.failedCount && c.failedCount > 0 ? "sale" : "success"}
              className="uppercase"
            >
              {c.passedCount || 0} Passed / {c.failedCount || 0} Failed
            </Badge>
          </div>
        ))}
      </div>

      <div className="pt-xs flex justify-end">
        <Link
          href={`/dashboard/runs/${pipelineRunId}/evidence`}
          className="text-body-strong text-ink hover:underline font-ui text-caption-md"
        >
          Open Evidence Collector &rarr;
        </Link>
      </div>
    </div>
  );
}
