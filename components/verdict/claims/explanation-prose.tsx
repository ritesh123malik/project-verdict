import { EmptyState } from "@/components/verdict/shared/empty-state";

interface ExplanationProseProps {
  explanation?: string | null;
  confidence?: number | null;
}

export function ExplanationProse({ explanation, confidence }: ExplanationProseProps) {
  if (!explanation) {
    return (
      <EmptyState
        icon="🧠"
        heading="No Reasoning Trace"
        body="No Evaluation Engine reasoning trace was recorded for this claim."
      />
    );
  }

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="flex items-center justify-between border-b border-hairline pb-xs">
        <h3 className="text-body-strong font-heading text-ink uppercase tracking-tight">
          EVALUATION ENGINE REASONING TRACE
        </h3>
        {typeof confidence === "number" && (
          <span className="text-caption-sm text-mute font-ui">
            Verdict Confidence: {(confidence * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <div className="max-w-[720px] text-body-md text-ink leading-[1.6] space-y-sm">
        <p>{explanation}</p>
      </div>
    </div>
  );
}
