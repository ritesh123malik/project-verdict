import { Badge } from "@/components/verdict/badge";
import { TestEvidence } from "@/src/types/evidence-bundle";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface TestResultsPanelProps {
  testEvidence?: TestEvidence[];
}

export function TestResultsPanel({ testEvidence = [] }: TestResultsPanelProps) {
  if (!testEvidence || testEvidence.length === 0) {
    return (
      <div id="panel-test-results" role="tabpanel" aria-labelledby="tab-test-results">
        <EmptyState
          icon="✅"
          heading="No Test Runner Executed"
          body="No automated test runner (Vitest/Jest) was configured or detected for this claim check."
        />
      </div>
    );
  }

  return (
    <div
      id="panel-test-results"
      role="tabpanel"
      aria-labelledby="tab-test-results"
      className="space-y-md font-body"
    >
      {testEvidence.map((t, index) => {
        const isPassed = t.failedCount === 0;

        return (
          <div key={index} className="bg-soft-cloud p-lg border border-hairline space-y-md">
            <div className="flex items-center justify-between">
              <div className="text-body-strong text-ink font-heading text-[18px]">{t.target}</div>
              <Badge variant={isPassed ? "success" : "sale"} className="uppercase font-ui">
                {t.passedCount} Passed / {t.failedCount} Failed
              </Badge>
            </div>

            {t.failingTestNames && t.failingTestNames.length > 0 && (
              <div className="bg-canvas border border-hairline p-md space-y-xs">
                <div className="text-caption-sm text-sale uppercase font-ui">
                  Failing Test Cases
                </div>
                <ul className="list-disc pl-md text-caption-md font-mono text-sale space-y-[2px]">
                  {t.failingTestNames.map((name, i) => (
                    <li key={i}>{name}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
