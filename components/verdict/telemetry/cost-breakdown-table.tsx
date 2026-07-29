import type { AgentCostBreakdown } from "@/src/lib/telemetry/aggregations";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface CostBreakdownTableProps {
  agentBreakdown: AgentCostBreakdown[];
  totalCostUsd: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  isPartial?: boolean;
}

export function CostBreakdownTable({
  agentBreakdown,
  totalCostUsd,
  totalPromptTokens,
  totalCompletionTokens,
  isPartial,
}: CostBreakdownTableProps) {
  return (
    <div className="bg-canvas border border-hairline space-y-md">
      <div className="px-lg pt-lg flex items-center justify-between">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          LLM COST BREAKDOWN BY AGENT
        </h2>
        {isPartial && (
          <span className="text-caption-sm font-ui text-mute border border-hairline px-xs py-[2px] rounded-full uppercase">
            Partial Run
          </span>
        )}
      </div>

      <div className="px-lg pb-md flex items-center gap-xl font-mono text-caption-md">
        <span className="text-mute">
          Prompt Tokens: <strong className="text-ink">{totalPromptTokens.toLocaleString()}</strong>
        </span>
        <span className="text-mute">
          Completion Tokens:{" "}
          <strong className="text-ink">{totalCompletionTokens.toLocaleString()}</strong>
        </span>
        <span className="text-mute">
          Total Cost: <strong className="text-ink">${totalCostUsd.toFixed(5)} USD</strong>
        </span>
      </div>

      {agentBreakdown.length === 0 ? (
        <div className="px-lg pb-lg">
          <EmptyState
            icon="💰"
            heading="No Agent Cost Data"
            body="No LLM agent calls were recorded for this pipeline run."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-caption-md font-body">
            <thead>
              <tr className="border-t border-hairline bg-soft-cloud">
                <th className="text-left px-lg py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Agent
                </th>
                <th className="text-left px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Model
                </th>
                <th className="text-right px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Calls
                </th>
                <th className="text-right px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Prompt Tok
                </th>
                <th className="text-right px-md py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Completion Tok
                </th>
                <th className="text-right px-lg py-sm text-caption-sm font-ui text-mute uppercase tracking-wide">
                  Cost USD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {agentBreakdown.map((row, i) => (
                <tr key={i} className="hover:bg-soft-cloud transition-colors">
                  <td className="px-lg py-md font-heading text-ink">{row.agentName}</td>
                  <td className="px-md py-md font-mono text-mute">{row.model}</td>
                  <td className="px-md py-md text-right font-mono text-ink">{row.callsCount}</td>
                  <td className="px-md py-md text-right font-mono text-ink">
                    {row.promptTokens.toLocaleString()}
                  </td>
                  <td className="px-md py-md text-right font-mono text-ink">
                    {row.completionTokens.toLocaleString()}
                  </td>
                  <td className="px-lg py-md text-right font-mono text-ink">
                    ${row.costUsd.toFixed(5)}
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
