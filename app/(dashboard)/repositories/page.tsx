import * as React from "react";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { RepositoryCard, RepositoryItem } from "@/components/verdict/repositories/repository-card";
import { RepositoryFilterSidebar } from "@/components/verdict/repositories/repository-filter-sidebar";
import { ConnectRepositoryButton } from "@/components/verdict/repositories/connect-repository-button";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface RepositoriesPageProps {
  searchParams: Promise<{
    status?: string;
    sort?: string;
  }>;
}

export default async function RepositoriesPage({ searchParams }: RepositoriesPageProps) {
  const resolvedParams = await searchParams;
  const activeStatus = resolvedParams.status || "all";
  const activeSort = resolvedParams.sort || "recent";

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

  const whereClause = userId ? { userId } : {};

  const dbRepositories = await prisma.repository.findMany({
    where: whereClause,
    orderBy: { updatedAt: "desc" },
    include: {
      pullRequests: {
        include: {
          pipelineRuns: {
            orderBy: { createdAt: "desc" },
            include: {
              trustScore: true,
            },
          },
        },
      },
    },
  });

  const formattedRepos: RepositoryItem[] = dbRepositories.map((repo) => {
    const allRuns = repo.pullRequests.flatMap((pr) =>
      pr.pipelineRuns.map((run) => ({ ...run, prNumber: pr.number })),
    );
    allRuns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const latestRun = allRuns[0];
    const latestTrustScore = latestRun?.trustScore?.score ?? null;

    return {
      id: repo.id,
      owner: repo.owner,
      name: repo.name,
      fullName: repo.fullName,
      pullRequestCount: repo.pullRequests.length,
      totalPipelineRuns: allRuns.length,
      latestTrustScore,
      latestRunStatus: latestRun?.status ?? null,
      latestPrNumber: latestRun?.prNumber ?? repo.pullRequests[0]?.number ?? null,
    };
  });

  // Filter based on URL parameter
  let filteredRepos = formattedRepos;
  if (activeStatus === "active") {
    filteredRepos = filteredRepos.filter((r) => r.totalPipelineRuns > 0);
  } else if (activeStatus === "unverified") {
    filteredRepos = filteredRepos.filter((r) => r.totalPipelineRuns === 0);
  }

  // Sort based on URL parameter
  if (activeSort === "name") {
    filteredRepos.sort((a, b) => a.name.localeCompare(b.name));
  } else if (activeSort === "score") {
    filteredRepos.sort((a, b) => (b.latestTrustScore ?? -1) - (a.latestTrustScore ?? -1));
  }

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Dashboard / <span className="text-ink font-medium">Connected Repositories</span>
        </div>
        <div className="flex items-center gap-xl">
          <ConnectRepositoryButton />
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full flex gap-section">
        {/* Filter Sidebar */}
        <React.Suspense fallback={<div className="w-[220px]" />}>
          <RepositoryFilterSidebar activeStatus={activeStatus} activeSort={activeSort} />
        </React.Suspense>

        {/* Repository Grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between border-b border-hairline pb-sm mb-lg">
            <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
              CONNECTED REPOSITORIES ({filteredRepos.length})
            </h1>
          </div>

          {filteredRepos.length === 0 ? (
            <EmptyState
              icon="📂"
              heading="No Matching Repositories"
              body="Try selecting a different filter status or connect a new GitHub repository."
              ctaLabel="Connect Repository"
              ctaHref="/repositories"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-section">
              {filteredRepos.map((repo) => (
                <RepositoryCard key={repo.id} repo={repo} />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
