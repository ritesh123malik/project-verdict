import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { SummaryStatTile } from "@/components/verdict/dashboard/summary-stat-tile";
import { RecentActivityList } from "@/components/verdict/dashboard/recent-activity-list";
import { DashboardEmptyState } from "@/components/verdict/dashboard/dashboard-empty-state";

export default async function DashboardPage() {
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

  // Scoped query for dashboard recent activity (bounded to 12)
  const whereClause = userId ? { pullRequest: { repository: { userId } } } : {};

  const runs = await prisma.pipelineRun.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    take: 12,
    include: {
      pullRequest: {
        include: {
          repository: true,
        },
      },
      trustScore: true,
    },
  });

  // Calculate stats
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [activeRunsCount, weeklyVerificationCount, trustScores] = await Promise.all([
    prisma.pipelineRun.count({
      where: {
        ...whereClause,
        status: {
          in: [
            "received",
            "ingested",
            "cloned",
            "extracted",
            "planned",
            "executing",
            "evaluating",
            "retrying",
          ],
        },
      },
    }),
    prisma.pipelineRun.count({
      where: {
        ...whereClause,
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.trustScore.findMany({
      where: userId ? { pipelineRun: { pullRequest: { repository: { userId } } } } : {},
      select: { score: true },
    }),
  ]);

  const avgTrustScore =
    trustScores.length > 0
      ? Math.round(trustScores.reduce((acc, curr) => acc + curr.score, 0) / trustScores.length)
      : 0;

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Dashboard / <span className="text-ink font-medium">Recent Activity</span>
        </div>
        <div className="flex items-center gap-xl text-caption-md text-ink">
          <span>Sort: Newest First</span>
          <span className="text-mute">|</span>
          <span>Bounded: Max 12</span>
        </div>
      </div>

      {/* Main Dashboard Content */}
      <main className="flex-1 px-[48px] py-section space-y-section max-w-[1440px] mx-auto w-full">
        {/* Summary Stat Tiles */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-section">
          <SummaryStatTile
            label="Active Runs"
            value={activeRunsCount}
            badgeText={activeRunsCount > 0 ? "Live" : "Idle"}
            description="Pipeline runs currently executing or retrying"
          />
          <SummaryStatTile
            label="Avg Trust Score"
            value={avgTrustScore > 0 ? `${avgTrustScore}/100` : "N/A"}
            badgeText="Verified"
            description="Average score across completed PR verifications"
          />
          <SummaryStatTile
            label="This Week's Verifications"
            value={weeklyVerificationCount}
            badgeText="7 Days"
            description="Total PR evaluation cycles run in the past week"
          />
        </section>

        {/* Recent Activity Grid or Empty State */}
        <section className="space-y-lg">
          <div className="flex items-center justify-between border-b border-hairline pb-sm">
            <h2 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
              RECENT ACTIVITY
            </h2>
            <span className="text-caption-md text-mute font-body">
              Showing {runs.length} recent runs
            </span>
          </div>

          {runs.length === 0 ? <DashboardEmptyState /> : <RecentActivityList runs={runs} />}
        </section>
      </main>

      <Footer />
    </div>
  );
}
