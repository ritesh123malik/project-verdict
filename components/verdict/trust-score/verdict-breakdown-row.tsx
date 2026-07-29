import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

export interface ClaimBreakdownItem {
  id: string;
  text: string;
  category: string;
  verdictStatus: string; // "confirmed" | "contradicted" | "unverified"
  retryRounds: number;
  baseWeight: number;
  retryPenalty: number;
  achievedPoints: number;
}

interface VerdictBreakdownRowProps {
  claims: ClaimBreakdownItem[];
}

export function VerdictBreakdownRow({ claims }: VerdictBreakdownRowProps) {
  if (!claims || claims.length === 0) {
    return (
      <EmptyState
        icon="📌"
        heading="No Claims For Breakdown"
        body="No claims are available to calculate a per-claim scoring breakdown."
      />
    );
  }

  return (
    <div className="space-y-sm font-body">
      <div className="text-heading-md font-heading text-ink uppercase tracking-tight mb-md">
        PER-CLAIM SCORING BREAKDOWN ({claims.length})
      </div>

      <div className="space-y-sm">
        {claims.map((claim) => {
          const v = claim.verdictStatus.toLowerCase();
          const hasRetry = claim.retryRounds > 0;

          let badgeVariant: "success" | "sale" | "info" | "outline" = "outline";
          if (v === "confirmed") badgeVariant = "success";
          else if (v === "contradicted") badgeVariant = "sale";
          else if (v === "unverified") badgeVariant = "info";

          return (
            <div
              key={claim.id}
              className="bg-soft-cloud p-lg border border-hairline flex flex-col md:flex-row items-start md:items-center justify-between gap-md"
            >
              <div className="space-y-xs max-w-[720px]">
                <div className="flex items-center gap-xs">
                  <span className="text-caption-sm bg-canvas border border-hairline px-xs py-[1px] font-ui uppercase text-ink">
                    {claim.category}
                  </span>
                  {hasRetry && (
                    <span className="text-caption-sm text-sale bg-canvas border border-sale px-xs py-[1px] font-ui">
                      Retried ({claim.retryRounds} round{claim.retryRounds > 1 ? "s" : ""})
                    </span>
                  )}
                </div>
                <div className="text-body-strong text-ink text-[16px]">{claim.text}</div>
                <div className="text-caption-sm text-mute font-mono">
                  Base: {claim.baseWeight.toFixed(2)} pts
                  {claim.retryPenalty > 0 &&
                    ` | Retry Penalty: -${claim.retryPenalty.toFixed(2)} pts`}
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-lg">
                <div className="text-right">
                  <div className="text-heading-md font-heading text-ink font-bold">
                    +{claim.achievedPoints.toFixed(2)} pts
                  </div>
                  <div className="text-caption-sm text-mute">Out of 1.00</div>
                </div>
                <Badge variant={badgeVariant} className="uppercase px-md py-[4px] font-ui">
                  {claim.verdictStatus}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
