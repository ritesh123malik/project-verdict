import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { PRHeader } from "@/components/verdict/pr/pr-header";
import { DisclosureRow } from "@/components/verdict/pr/disclosure-row";
import { ClaimSummaryList } from "@/components/verdict/pr/claim-summary-list";
import { EvidenceSummary } from "@/components/verdict/pr/evidence-summary";
import { TimelineSummary } from "@/components/verdict/pr/timeline-summary";
import { RetrySummary } from "@/components/verdict/pr/retry-summary";
import { RealtimePRDetailClient } from "@/components/verdict/pr/realtime-pr-detail-client";

interface PRPageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PRDetailPage({ params }: PRPageProps) {
  const { repo: repoParam, number: numberParam } = await params;
  const decodedRepo = decodeURIComponent(repoParam);
  const prNumber = parseInt(numberParam, 10);

  if (isNaN(prNumber)) {
    notFound();
  }

  const { session } = await getSession();

  let userId: string | null = null;
  if (session?.user) {
    const dbUser = await prisma.user.findUnique({
      where: { supabaseUserId: session.user.id },
    });
    if (dbUser) {
      userId = dbUser.id;
    }
  }

  // Find repository & pull request
  const pullRequest = await prisma.pullRequest.findFirst({
    where: {
      number: prNumber,
      repository: {
        OR: [{ fullName: decodedRepo }, { name: decodedRepo }],
        ...(userId ? { userId } : {}),
      },
    },
    include: {
      repository: true,
      pipelineRuns: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          trustScore: true,
          stateTransitions: { orderBy: { createdAt: "asc" } },
        },
      },
      claims: {
        include: {
          verdict: true,
          verificationPlans: {
            include: {
              checks: true,
            },
          },
          retryAttempts: {
            include: {
              codexFixAttempt: true,
            },
            orderBy: { roundNumber: "asc" },
          },
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const latestRun = pullRequest.pipelineRuns[0];
  if (!latestRun) {
    return (
      <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
        <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />
        <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-body-strong font-heading text-ink uppercase mb-sm">
              No Pipeline Run Found
            </h2>
            <p className="text-body-base text-mute">
              This pull request has not been processed yet.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }
  const pipelineRunId = latestRun.id;
  // Aggregate checks across claims
  const allChecks = pullRequest.claims.flatMap((c) => c.verificationPlans.flatMap((p) => p.checks));

  // Aggregate retry attempts across claims
  const allRetries = pullRequest.claims.flatMap((c) => c.retryAttempts);
  allRetries.sort((a, b) => a.roundNumber - b.roundNumber);

  // Fetch logs if pipeline run exists
  const [toolCallLogs, agentCalls] = latestRun
    ? await Promise.all([
        prisma.toolCallLog.findMany({
          where: { pipelineRunId: latestRun.id },
          orderBy: { createdAt: "asc" },
        }),
        prisma.agentCall.findMany({
          where: {
            createdAt: {
              gte: new Date(latestRun.createdAt.getTime() - 2000),
              lte: new Date(latestRun.updatedAt.getTime() + 2000),
            },
          },
          orderBy: { createdAt: "asc" },
        }),
      ])
    : [[], []];

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} /{" "}
          <span className="text-ink font-medium">PR #{pullRequest.number}</span>
        </div>
      </div>

      {/* Main PR Detail Content with Realtime Updates */}
      <RealtimePRDetailClient
        initialPipelineRunId={pipelineRunId}
        prNumber={pullRequest.number}
        prTitle={pullRequest.title}
        authorLogin={pullRequest.authorLogin}
        headSha={pullRequest.headSha}
        repoFullName={pullRequest.repository.fullName}
        initialStatus={latestRun?.status || pullRequest.status}
        initialClaims={pullRequest.claims}
        initialChecks={allChecks}
        initialRetries={allRetries}
        initialTransitions={latestRun?.stateTransitions || []}
        initialToolCallLogs={toolCallLogs}
        initialAgentCalls={agentCalls}
        initialTrustScore={latestRun?.trustScore?.score}
      />

      <Footer />
    </div>
  );
}
