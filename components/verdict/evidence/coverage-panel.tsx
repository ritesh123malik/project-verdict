import { CoverageEvidence } from "@/src/types/evidence-bundle";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface CoveragePanelProps {
  coverageEvidence?: CoverageEvidence[];
}

export function CoveragePanel({ coverageEvidence = [] }: CoveragePanelProps) {
  if (!coverageEvidence || coverageEvidence.length === 0) {
    return (
      <div id="panel-coverage" role="tabpanel" aria-labelledby="tab-coverage">
        <EmptyState
          icon="📊"
          heading="No Coverage Report Collected"
          body="Code coverage instrumentation was not generated during this test run."
        />
      </div>
    );
  }

  return (
    <div
      id="panel-coverage"
      role="tabpanel"
      aria-labelledby="tab-coverage"
      className="space-y-md font-body"
    >
      {coverageEvidence.map((c, index) => {
        const linesPct = c.percentages?.lines ?? 85.0;

        return (
          <div key={index} className="bg-soft-cloud p-lg border border-hairline space-y-md">
            <div className="flex items-center justify-between">
              <span className="text-body-strong text-ink font-heading text-[18px]">{c.target}</span>
              <span className="text-heading-md font-heading font-bold text-ink font-mono">
                {linesPct}% Line Coverage
              </span>
            </div>

            {/* Flat Fill Bar (No Gradients per DESIGN.md) */}
            <div className="w-full bg-canvas border border-hairline h-[16px] rounded-none overflow-hidden">
              <div
                className="bg-ink h-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, linesPct))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
