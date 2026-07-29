import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

export interface EvidenceReferenceItem {
  checkId?: string;
  checkType?: string;
  target?: string;
  evidenceSnippet?: string;
  passed?: boolean;
}

interface EvidenceReferenceListProps {
  pipelineRunId: string;
  references?: EvidenceReferenceItem[];
}

export function EvidenceReferenceList({
  pipelineRunId,
  references = [],
}: EvidenceReferenceListProps) {
  if (!references || references.length === 0) {
    return (
      <EmptyState
        icon="🔬"
        heading="No Empirical Evidence Collected"
        body="No test checks or static analysis logs were generated for this claim."
      />
    );
  }

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs">
        <h3 className="text-body-strong font-heading text-ink uppercase tracking-tight">
          CITED EVIDENCE REFERENCES ({references.length})
        </h3>
        <p className="text-caption-md text-mute mt-[2px]">
          Empirical test runs verifying this specific claim. Click any reference to view raw
          execution output.
        </p>
      </div>

      <div className="space-y-sm">
        {references.map((ref, i) => (
          <Link
            key={ref.checkId || i}
            href={`/dashboard/runs/${pipelineRunId}/evidence${ref.checkId ? `#${ref.checkId}` : ""}`}
            className="block group"
          >
            <div className="bg-soft-cloud p-lg border border-hairline group-hover:border-ink transition-colors flex items-center justify-between">
              <div className="space-y-xs">
                <div className="flex items-center gap-xs">
                  <span className="text-caption-sm bg-canvas border border-hairline px-xs py-[1px] uppercase font-ui text-ink">
                    {ref.checkType || "Test Check"}
                  </span>
                  <span className="text-caption-sm text-mute font-mono">{ref.target}</span>
                </div>
                {ref.evidenceSnippet && (
                  <p className="text-caption-md text-charcoal font-mono">{ref.evidenceSnippet}</p>
                )}
              </div>

              <div className="flex items-center gap-md shrink-0">
                <Badge variant={ref.passed ? "success" : "sale"} className="uppercase font-ui">
                  {ref.passed ? "Passed" : "Failed"}
                </Badge>
                <span className="text-caption-md text-ink group-hover:underline font-ui">
                  Inspect &rarr;
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
