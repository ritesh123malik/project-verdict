import Link from "next/link";

import { TimelineSection } from "@/components/verdict/timeline/timeline-section";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface StateTransition {
  id: string;
  fromState: string;
  toState: string;
  createdAt: string | Date;
}

interface TimelineSummaryProps {
  pipelineRunId: string;
  transitions?: StateTransition[];
}

export function TimelineSummary({ pipelineRunId, transitions = [] }: TimelineSummaryProps) {
  if (!transitions || transitions.length === 0) {
    return (
      <EmptyState
        icon="⏳"
        heading="No State Transitions Yet"
        body="Pipeline state transitions will appear here as the orchestration engine runs."
      />
    );
  }

  return (
    <div className="space-y-md font-body">
      <TimelineSection transitions={transitions} />

      <div className="pt-xs flex justify-end">
        <Link
          href={`/dashboard/runs/${pipelineRunId}/timeline`}
          className="text-body-strong text-ink hover:underline font-ui text-caption-md"
        >
          Open Full State Timeline &rarr;
        </Link>
      </div>
    </div>
  );
}
