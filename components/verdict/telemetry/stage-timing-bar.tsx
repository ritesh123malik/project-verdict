import type { StageTimingItem } from "@/src/lib/telemetry/aggregations";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface StageTimingBarProps {
  stages: StageTimingItem[];
  totalDurationMs: number;
  isPartial?: boolean;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60_000).toFixed(1)}m`;
}

export function StageTimingBar({ stages, totalDurationMs, isPartial }: StageTimingBarProps) {
  return (
    <div className="bg-canvas border border-hairline space-y-md">
      <div className="px-lg pt-lg flex items-center justify-between">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          STAGE TIMING BREAKDOWN
        </h2>
        <div className="flex items-center gap-md">
          {isPartial && (
            <span className="text-caption-sm font-ui text-mute border border-hairline px-xs py-[2px] rounded-full uppercase">
              Partial
            </span>
          )}
          <span className="font-mono text-caption-md text-mute">
            Total: <strong className="text-ink">{formatDuration(totalDurationMs)}</strong>
          </span>
        </div>
      </div>

      {stages.length === 0 ? (
        <div className="px-lg pb-lg">
          <EmptyState
            icon="⏱️"
            heading="No Timing Data"
            body="No pipeline stage transitions were recorded for this run."
          />
        </div>
      ) : (
        <div className="px-lg pb-lg space-y-sm">
          {stages.map((stage, i) => {
            const pct =
              totalDurationMs > 0
                ? Math.max(2, Math.round((stage.durationMs / totalDurationMs) * 100))
                : 0;
            return (
              <div key={i} className="space-y-[4px]">
                <div className="flex items-center justify-between text-caption-sm font-ui">
                  <span className="text-ink uppercase tracking-wide">{stage.stage}</span>
                  <span className="font-mono text-mute">{formatDuration(stage.durationMs)}</span>
                </div>
                {/* Flat fill bar — no gradients per DESIGN.md */}
                <div className="h-[6px] bg-soft-cloud border border-hairline-soft w-full">
                  <div
                    className="h-full bg-ink transition-all"
                    style={{ width: `${pct}%` }}
                    role="meter"
                    aria-label={`${stage.stage}: ${formatDuration(stage.durationMs)}`}
                    aria-valuenow={stage.durationMs}
                    aria-valuemin={0}
                    aria-valuemax={totalDurationMs}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
