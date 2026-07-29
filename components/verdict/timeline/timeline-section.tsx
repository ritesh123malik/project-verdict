import { TimelineStep, TimelineTransitionItem } from "./timeline-step";

import { EmptyState } from "@/components/verdict/shared/empty-state";

interface TimelineSectionProps {
  transitions?: Array<{
    id: string;
    fromState: string;
    toState: string;
    createdAt: string | Date;
  }>;
}

export function TimelineSection({ transitions = [] }: TimelineSectionProps) {
  if (!transitions || transitions.length === 0) {
    return (
      <EmptyState
        icon="⏳"
        heading="No State Transitions Yet"
        body="Pipeline state transitions will appear here as the orchestration engine runs."
      />
    );
  }

  // Calculate durations & detect retry loop-backs
  const seenStates = new Set<string>();
  let retryCount = 0;

  const steps: TimelineTransitionItem[] = transitions.map((t, index) => {
    const currentDate = new Date(t.createdAt).getTime();
    const nextDate = transitions[index + 1]
      ? new Date(transitions[index + 1].createdAt).getTime()
      : null;
    const durationMs = nextDate ? nextDate - currentDate : undefined;

    const isRepeated = seenStates.has(t.toState);
    if (isRepeated) {
      retryCount++;
    }
    seenStates.add(t.toState);

    const isLast = index === transitions.length - 1;

    return {
      id: t.id,
      fromState: t.fromState,
      toState: t.toState,
      createdAt: t.createdAt,
      durationMs,
      isRetryLoopback: isRepeated,
      retryRoundNumber: isRepeated ? retryCount : undefined,
      status: isLast ? "active" : "completed",
    };
  });

  return (
    <div className="space-y-lg font-body">
      <div className="border-b border-hairline pb-xs flex items-center justify-between">
        <h3 className="text-body-strong font-heading text-ink uppercase tracking-tight">
          ORCHESTRATION STATE MACHINE TIMELINE ({transitions.length} STEPS)
        </h3>
        <span className="text-caption-sm text-mute font-ui">
          Real-time updates target (Prompt 60)
        </span>
      </div>

      {/* Semantic HTML ordered list <ol> per accessibility requirement */}
      <ol className="relative border-l-2 border-hairline ml-[16px] space-y-md pl-[28px] py-xs list-none">
        {steps.map((step, idx) => (
          <TimelineStep key={step.id} step={step} stepNumber={idx + 1} />
        ))}
      </ol>
    </div>
  );
}
