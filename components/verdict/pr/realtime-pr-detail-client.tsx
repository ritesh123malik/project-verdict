"use client";

import { useRealtimePipelineRun } from "@/src/hooks/use-realtime-pipeline-run";
import { PRHeader } from "@/components/verdict/pr/pr-header";
import { DisclosureRow } from "@/components/verdict/pr/disclosure-row";
import { ClaimSummaryList } from "@/components/verdict/pr/claim-summary-list";
import { EvidenceSummary } from "@/components/verdict/pr/evidence-summary";
import { TimelineSummary } from "@/components/verdict/pr/timeline-summary";
import { RetrySummary } from "@/components/verdict/pr/retry-summary";
import { ExecutionLogSummary } from "@/components/verdict/pr/execution-log-summary";

interface RealtimePRDetailClientProps {
  initialPipelineRunId: string;
  prNumber: number;
  prTitle: string;
  authorLogin: string;
  headSha: string;
  repoFullName: string;
  initialStatus: string;
  initialClaims: any[];
  initialChecks: any[];
  initialRetries: any[];
  initialTransitions: any[];
  initialToolCallLogs: any[];
  initialAgentCalls: any[];
  initialTrustScore?: number;
}

export function RealtimePRDetailClient({
  initialPipelineRunId,
  prNumber,
  prTitle,
  authorLogin,
  headSha,
  repoFullName,
  initialStatus,
  initialClaims,
  initialChecks,
  initialRetries,
  initialTransitions,
  initialToolCallLogs,
  initialAgentCalls,
  initialTrustScore,
}: RealtimePRDetailClientProps) {
  // Subscribe to live row-level changes for this pipeline run via Supabase Realtime
  const { run, stateTransitions, toolCallLogs, agentCalls, trustScore } =
    useRealtimePipelineRun(initialPipelineRunId);

  // Combine initial server-rendered data with realtime stream payload
  const currentStatus = run?.status || initialStatus;
  const currentTransitions = stateTransitions.length > 0 ? stateTransitions : initialTransitions;
  const currentToolLogs = toolCallLogs.length > 0 ? toolCallLogs : initialToolCallLogs;
  const currentAgentCalls = agentCalls.length > 0 ? agentCalls : initialAgentCalls;
  const currentTrustScore = trustScore?.score ?? initialTrustScore;

  return (
    <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section font-body">
      {/* Header Block with Live Status & Live Trust Score */}
      <PRHeader
        pipelineRunId={initialPipelineRunId}
        prNumber={prNumber}
        prTitle={prTitle}
        authorLogin={authorLogin}
        headSha={headSha}
        repoFullName={repoFullName}
        status={currentStatus}
        trustScore={currentTrustScore}
      />

      {/* PDP Disclosure Accordion Section */}
      <section className="bg-canvas border-t border-hairline pt-md">
        {/* Disclosure Row 1: Claims */}
        <DisclosureRow
          id="claims"
          title="Extracted Claims"
          count={initialClaims.length}
          defaultOpen={true}
        >
          <ClaimSummaryList claims={initialClaims} pipelineRunId={initialPipelineRunId} />
        </DisclosureRow>

        {/* Disclosure Row 2: Evidence */}
        <DisclosureRow id="evidence" title="Empirical Evidence Collection" defaultOpen={true}>
          <EvidenceSummary pipelineRunId={initialPipelineRunId} checks={initialChecks} />
        </DisclosureRow>

        {/* Disclosure Row 3: Timeline with Live State Machine Transition Stream */}
        <DisclosureRow id="timeline" title="Pipeline State Timeline" defaultOpen={false}>
          <div aria-live="polite" aria-label="Pipeline state timeline updates">
            <TimelineSummary
              pipelineRunId={initialPipelineRunId}
              transitions={currentTransitions}
            />
          </div>
        </DisclosureRow>

        {/* Disclosure Row 4: Retry History */}
        <DisclosureRow
          id="retries"
          title="Codex Autonomous Retry History"
          count={initialRetries.length}
          defaultOpen={initialRetries.length > 0}
        >
          <RetrySummary pipelineRunId={initialPipelineRunId} retries={initialRetries} />
        </DisclosureRow>

        {/* Disclosure Row 5: Execution Logs */}
        <DisclosureRow id="logs" title="Agent & Tool Execution Logs" defaultOpen={false}>
          <ExecutionLogSummary
            pipelineRunId={initialPipelineRunId}
            toolCallLogs={currentToolLogs}
            agentCalls={currentAgentCalls}
          />
        </DisclosureRow>
      </section>
    </main>
  );
}
