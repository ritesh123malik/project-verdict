import { FailingTestSnippet } from "./failing-test-snippet";

import { Badge } from "@/components/verdict/badge";

export interface VerificationCheckItem {
  id: string;
  type: string;
  target: string;
  rationale: string;
  status: string;
  passedCount?: number | null;
  failedCount?: number | null;
  failingTestNames?: any;
  verificationRuns?: Array<{
    stdoutSummary?: string | null;
    durationMs?: number | null;
  }>;
}

interface TestSuiteSummaryCardProps {
  check: VerificationCheckItem;
}

export function TestSuiteSummaryCard({ check }: TestSuiteSummaryCardProps) {
  const isFailed = (check.failedCount || 0) > 0 || check.status === "failed";
  const run = check.verificationRuns?.[0];

  return (
    <div
      id={check.id}
      className="bg-soft-cloud p-lg border border-hairline rounded-none shadow-none space-y-md focus:outline-none focus:ring-2 focus:ring-ink"
      tabIndex={-1}
    >
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-md">
        <div className="flex items-center gap-xs">
          <Badge
            variant="outline"
            className="uppercase text-[11px] bg-canvas text-ink px-xs py-[1px] font-ui"
          >
            {check.type}
          </Badge>
          <span className="text-body-strong font-heading text-ink text-[18px]">{check.target}</span>
        </div>

        <Badge variant={isFailed ? "sale" : "success"} className="uppercase font-ui">
          {check.passedCount || 0} Passed / {check.failedCount || 0} Failed
        </Badge>
      </div>

      {/* Rationale description */}
      <p className="text-body-md text-charcoal font-body leading-[1.5]">{check.rationale}</p>

      {/* Failing Snippet / Output Logs */}
      <FailingTestSnippet
        failingTestNames={check.failingTestNames}
        stdoutSummary={run?.stdoutSummary}
      />
    </div>
  );
}
