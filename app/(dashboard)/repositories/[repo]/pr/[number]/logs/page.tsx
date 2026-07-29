import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { ExecutionMetadata } from "@/components/verdict/sandbox/execution-metadata";
import { OutputTabs } from "@/components/verdict/sandbox/output-tabs";

interface PRLogsPageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PRLogsPage({ params }: PRLogsPageProps) {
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
      },
      claims: {
        include: {
          verificationPlans: {
            include: {
              checks: {
                include: {
                  verificationRuns: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const latestRun = pullRequest.pipelineRuns[0];

  const allChecks = pullRequest.claims.flatMap((c) => c.verificationPlans.flatMap((p) => p.checks));

  const runSample = allChecks[0]?.verificationRuns[0];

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
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">Execution Logs</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        <ExecutionMetadata
          repoFullName={pullRequest.repository.fullName}
          prNumber={pullRequest.number}
          status={latestRun?.status || pullRequest.status}
          exitCode={runSample?.exitCode ?? 0}
          durationMs={runSample?.durationMs ?? 1200}
        />

        <OutputTabs
          stdout={runSample?.stdoutSummary}
          stderr={null}
          toolCallLogs={toolCallLogs}
          agentCalls={agentCalls}
        />
      </main>

      <Footer />
    </div>
  );
}
