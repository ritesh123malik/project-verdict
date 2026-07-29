import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import {
  calculatePipelineCost,
  getStageTiming,
  getRetryEffectiveness,
} from "@/src/lib/telemetry/aggregations";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { TelemetryStatTile } from "@/components/verdict/telemetry/telemetry-stat-tile";
import { CostBreakdownTable } from "@/components/verdict/telemetry/cost-breakdown-table";
import { StageTimingBar } from "@/components/verdict/telemetry/stage-timing-bar";
import { RetryEffectivenessTable } from "@/components/verdict/telemetry/retry-effectiveness-table";
import { EmptyState } from "@/components/verdict/shared/empty-state";

export default async function TelemetryPage() {
  const { session } = await getSession();

  let userId: string | null = null;
  let repositories: { id: string; fullName: string }[] = [];

  if (session?.user) {
    const dbUser = await prisma.user.findUnique({
      where: { supabaseUserId: session.user.id },
      include: {
        repositories: { select: { id: true, fullName: true }, orderBy: { createdAt: "desc" } },
      },
    });
    if (dbUser) {
      userId = dbUser.id;
      repositories = dbUser.repositories;
    }
  }

  // Judge mode (no OAuth session): show global telemetry across seeded demo repos
  const latestRun = await prisma.pipelineRun.findFirst({
    where:
      repositories.length > 0
        ? { pullRequest: { repositoryId: { in: repositories.map((r) => r.id) } } }
        : {},
    orderBy: { updatedAt: "desc" },
    include: { pullRequest: { include: { repository: true } } },
  });

  // Fetch all three telemetry aggregations in parallel
  const [costReport, stagingReport, retryReport] = await Promise.all([
    latestRun ? calculatePipelineCost(latestRun.id) : null,
    latestRun ? getStageTiming(latestRun.id) : null,
    getRetryEffectiveness(repositories[0]?.id ?? latestRun?.pullRequest.repositoryId),
  ]);

  const totalRuns = await prisma.pipelineRun.count({
    where:
      repositories.length > 0
        ? { pullRequest: { repositoryId: { in: repositories.map((r) => r.id) } } }
        : {},
  });

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={!!session} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center font-ui">
        <div className="text-caption-md text-mute">
          Dashboard / <span className="text-ink font-medium">Pipeline Telemetry</span>
        </div>
      </div>

      <main
        id="main-content"
        className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section"
      >
        {/* Page header */}
        <div className="border-b border-hairline pb-sm">
          <h1 className="text-heading-xl md:text-[36px] font-heading text-ink uppercase tracking-tight">
            PIPELINE TELEMETRY
          </h1>
          <p className="text-caption-md text-mute mt-[2px] font-body">
            LLM cost attribution, per-stage timing, and Codex retry effectiveness across all
            connected repositories.
            {latestRun && (
              <>
                {" "}
                Showing data for{" "}
                <strong className="text-ink">
                  {latestRun.pullRequest.repository.fullName} PR #{latestRun.pullRequest.number}
                </strong>{" "}
                (most recent run).
              </>
            )}
          </p>
        </div>

        {/* Headline stat tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
          <TelemetryStatTile
            label="Pipeline Runs"
            value={totalRuns.toString()}
            sub="across all connected repos"
          />
          <TelemetryStatTile
            label="Total LLM Cost"
            value={costReport ? `$${costReport.totalCostUsd.toFixed(4)}` : "—"}
            sub="USD for latest run"
          />
          <TelemetryStatTile
            label="End-to-End Duration"
            value={
              stagingReport && stagingReport.totalDurationMs > 0
                ? `${(stagingReport.totalDurationMs / 1000).toFixed(1)}s`
                : "—"
            }
            sub="for latest run"
          />
          <TelemetryStatTile
            label="Codex Fix Rate"
            value={`${retryReport.retryEffectivenessRate.toFixed(1)}%`}
            sub={`${retryReport.successfulFixes} of ${retryReport.totalClaimsWithRetry} retried claims fixed`}
            accent={retryReport.retryEffectivenessRate >= 50}
          />
        </div>

        {/* Cost breakdown — only if we have a run */}
        {costReport ? (
          <CostBreakdownTable
            agentBreakdown={costReport.agentBreakdown}
            totalCostUsd={costReport.totalCostUsd}
            totalPromptTokens={costReport.totalPromptTokens}
            totalCompletionTokens={costReport.totalCompletionTokens}
            isPartial={costReport.isPartial}
          />
        ) : (
          <EmptyState
            icon="📊"
            heading="No Pipeline Runs Found"
            body="Connect a repository and trigger a verification to see cost telemetry here."
            ctaLabel="View Repositories"
            ctaHref="/repositories"
          />
        )}

        {/* Stage timing bars */}
        {stagingReport ? (
          <StageTimingBar
            stages={stagingReport.stages}
            totalDurationMs={stagingReport.totalDurationMs}
            isPartial={stagingReport.isPartial}
          />
        ) : (
          <EmptyState
            icon="⏱️"
            heading="No Stage Timing Data"
            body="No stage timing data is available for the latest pipeline run."
          />
        )}

        {/* Retry effectiveness table */}
        <RetryEffectivenessTable
          totalClaimsWithRetry={retryReport.totalClaimsWithRetry}
          successfulFixes={retryReport.successfulFixes}
          retryEffectivenessRate={retryReport.retryEffectivenessRate}
          breakdownByCategory={retryReport.breakdownByCategory}
        />
      </main>

      <Footer />
    </div>
  );
}
