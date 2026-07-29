import { StatusDot } from "./status-dot";

import { Badge } from "@/components/verdict/badge";

export interface TimelineTransitionItem {
  id: string;
  fromState: string;
  toState: string;
  createdAt: string | Date;
  durationMs?: number;
  isRetryLoopback?: boolean;
  retryRoundNumber?: number;
  status?: "completed" | "active" | "failed";
}

interface TimelineStepProps {
  step: TimelineTransitionItem;
  stepNumber: number;
}

export function TimelineStep({ step, stepNumber }: TimelineStepProps) {
  const formattedTime = new Date(step.createdAt).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const durationStr =
    typeof step.durationMs === "number"
      ? step.durationMs > 1000
        ? `${(step.durationMs / 1000).toFixed(1)}s`
        : `${step.durationMs}ms`
      : null;

  return (
    <li className="relative group font-body">
      {/* Absolute Positioning for StatusDot */}
      <div className="absolute -left-[31px] top-[4px]">
        <StatusDot status={step.status || "completed"} />
      </div>

      <div className="bg-soft-cloud p-md border border-hairline space-y-xs">
        {/* Header Row: Step Number, State Transition, and Duration Badge */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-xs">
          <div className="flex items-center gap-xs">
            <span className="text-caption-sm text-mute font-mono">#{stepNumber}</span>
            <span className="text-body-strong font-heading text-ink uppercase tracking-tight">
              {step.fromState} &rarr; {step.toState}
            </span>
          </div>

          <div className="flex items-center gap-xs shrink-0">
            {durationStr && (
              <Badge
                variant="outline"
                className="font-mono text-caption-sm bg-canvas text-ink px-xs py-[1px]"
              >
                {durationStr}
              </Badge>
            )}
            <span className="text-caption-sm text-mute font-mono">{formattedTime}</span>
          </div>
        </div>

        {/* Retry Loop-Back Badge if applicable */}
        {step.isRetryLoopback && (
          <div className="pt-xs flex items-center gap-xs">
            <Badge variant="sale" className="uppercase font-ui text-[11px] px-xs py-[1px]">
              Retry Round #{step.retryRoundNumber || 1} Re-verification Loop-back
            </Badge>
            <span className="text-caption-sm text-mute italic">
              Autonomous Codex patch applied &mdash; re-running verification suite
            </span>
          </div>
        )}
      </div>
    </li>
  );
}
