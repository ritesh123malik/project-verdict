import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

export interface ClaimItem {
  id: string;
  text: string;
  category: string;
  confidence: number;
  status: string;
  verdict?: {
    verdict: string;
    confidence: number;
    explanation: string;
  } | null;
}

interface ClaimSummaryListProps {
  claims: ClaimItem[];
  pipelineRunId: string;
}

export function ClaimSummaryList({ claims, pipelineRunId }: ClaimSummaryListProps) {
  if (!claims || claims.length === 0) {
    return (
      <EmptyState
        icon="📝"
        heading="No Claims Extracted"
        body="No verifiable natural language claims were identified in this pull request."
      />
    );
  }

  return (
    <div className="space-y-md font-body">
      <div className="space-y-sm">
        {claims.map((claim) => {
          const v = claim.verdict?.verdict?.toLowerCase();
          let badgeVariant: "success" | "sale" | "info" | "outline" = "outline";
          if (v === "confirmed") badgeVariant = "success";
          else if (v === "contradicted") badgeVariant = "sale";

          return (
            <div
              key={claim.id}
              className="bg-soft-cloud p-lg border border-hairline flex flex-col md:flex-row items-start md:items-center justify-between gap-md"
            >
              <div className="space-y-xs max-w-[800px]">
                <div className="flex items-center gap-xs">
                  <span className="text-caption-sm bg-canvas border border-hairline px-xs py-[1px] uppercase font-ui text-ink">
                    {claim.category}
                  </span>
                  <span className="text-caption-sm text-mute">
                    Confidence: {(claim.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="text-body-strong text-ink text-[16px]">{claim.text}</div>
                {claim.verdict?.explanation && (
                  <p className="text-caption-md text-charcoal italic">
                    &ldquo;{claim.verdict.explanation}&rdquo;
                  </p>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-md">
                <Badge variant={badgeVariant} className="uppercase px-md py-[4px] font-ui">
                  {claim.verdict?.verdict || claim.status}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-xs flex justify-end">
        <Link
          href={`/dashboard/runs/${pipelineRunId}/claims`}
          className="text-body-strong text-ink hover:underline font-ui text-caption-md"
        >
          Open Claims Viewer &rarr;
        </Link>
      </div>
    </div>
  );
}
