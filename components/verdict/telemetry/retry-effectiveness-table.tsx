import type { RetryCategoryBreakdown } from "@/src/lib/telemetry/aggregations";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface RetryEffectivenessTableProps {
  totalClaimsWithRetry: number;
  successfulFixes: number;
  retryEffectivenessRate: number;
  breakdownByCategory: RetryCategoryBreakdown[];
}

export function RetryEffectivenessTable({
  totalClaimsWithRetry,
  successfulFixes,
  retryEffectivenessRate,
  breakdownByCategory,
}: RetryEffectivenessTableProps) {
  return (
    <div className="bg-canvas border border-hairline space-y-md">
      <div className="px-lg pt-lg flex items-center justify-between">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          CODEX RETRY EFFECTIVENESS
        </h2>
        <div className="font-mono text-caption-md text-mute">
          Overall:{" "}
          <strong className={`${retryEffectivenessRate >= 50 ? "text-success" : "text-ink"}`}>
            {retryEffectivenessRate.toFixed(1)}%
          </strong>
        </div>
      </div>

      <div className="px-lg pb-md flex items-center gap-xl font-mono text-caption-md">
        <span className="text-mute">
          Claims With Retry: <strong className="text-ink">{totalClaimsWithRetry}</strong>
        </span>
        <span className="text-mute">
          Fixed by Codex: <strong className="text-success">{successfulFixes}</strong>
        </span>
        <span className="text-mute">
          Still Failed:{" "}
          <strong className="text-sale">{totalClaimsWithRetry - successfulFixes}</strong>
        </span>
      </div>

      {breakdownByCategory.length === 0 ? (
        <div className="px-lg pb-lg">
          <EmptyState
            icon="🔄"
            heading="No Retry Data Yet"
            body="No claims have triggered Codex retry rounds. Retry effectiveness will appear here once retries run."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-caption-md font-body">
            <thead>
              <tr className="border-t border-hairline bg-soft-cloud">
                <th className="text-left px-lg py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Claim Category
                </th>
                <th className="text-right px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Total
                </th>
                <th className="text-right px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Fixed
                </th>
                <th className="text-right px-lg py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {breakdownByCategory.map((row, i) => (
                <tr key={i} className="hover:bg-soft-cloud transition-colors">
                  <td className="px-lg py-md font-heading text-ink capitalize">{row.category}</td>
                  <td className="px-md py-md text-right font-mono text-ink">{row.totalClaims}</td>
                  <td className="px-md py-md text-right font-mono text-success">
                    {row.successfulFixes}
                  </td>
                  <td className="px-lg py-md text-right font-mono">
                    <span className={row.effectivenessRate >= 50 ? "text-success" : "text-mute"}>
                      {row.effectivenessRate.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
