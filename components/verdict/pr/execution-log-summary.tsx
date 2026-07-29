import Link from "next/link";

interface ToolCallLogItem {
  id: string;
  agentName: string;
  toolName: string;
  createdAt: string | Date;
}

interface AgentCallItem {
  id: string;
  agentName: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
}

interface ExecutionLogSummaryProps {
  pipelineRunId: string;
  toolCallLogs?: ToolCallLogItem[];
  agentCalls?: AgentCallItem[];
}

export function ExecutionLogSummary({
  pipelineRunId,
  toolCallLogs = [],
  agentCalls = [],
}: ExecutionLogSummaryProps) {
  const totalPrompt = agentCalls.reduce((acc, c) => acc + c.promptTokens, 0);
  const totalCompletion = agentCalls.reduce((acc, c) => acc + c.completionTokens, 0);

  return (
    <div className="space-y-md font-body">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Agent Invocations</div>
          <div className="text-heading-lg text-ink font-heading">{agentCalls.length}</div>
        </div>
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Tool Call Executions</div>
          <div className="text-heading-lg text-ink font-heading">{toolCallLogs.length}</div>
        </div>
        <div className="bg-soft-cloud p-md border border-hairline">
          <div className="text-caption-sm text-mute uppercase font-ui">Total Tokens</div>
          <div className="text-heading-lg text-ink font-heading">
            {totalPrompt + totalCompletion}
          </div>
        </div>
      </div>

      <div className="pt-xs flex justify-end">
        <Link
          href={`/dashboard/runs/${pipelineRunId}/logs`}
          className="text-body-strong text-ink hover:underline font-ui text-caption-md"
        >
          Open Log Console &rarr;
        </Link>
      </div>
    </div>
  );
}
