import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { TimelineSection } from "@/components/verdict/timeline/timeline-section";

interface PRTimelinePageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PRTimelinePage({ params }: PRTimelinePageProps) {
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
        include: {
          stateTransitions: { orderBy: { createdAt: "asc" } },
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const latestRun = pullRequest.pipelineRuns[0];

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">State Machine Timeline</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        <div className="border-b border-hairline pb-sm">
          <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
            PIPELINE ORCHESTRATION TIMELINE
          </h1>
          <p className="text-caption-md text-mute mt-[2px]">
            Full audit trail of state transitions for PR #{pullRequest.number}
          </p>
        </div>

        <TimelineSection transitions={latestRun?.stateTransitions || []} />
      </main>

      <Footer />
    </div>
  );
}
