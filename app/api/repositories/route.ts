import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

export async function GET(_req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      env.NEXT_PUBLIC_SUPABASE_URL!,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let userId: string | null = null;
    if (user) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
      });
      if (dbUser) {
        userId = dbUser.id;
      }
    }

    const whereClause = userId ? { userId } : {};

    const repositories = await prisma.repository.findMany({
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

    const formattedRepos = repositories.map((repo) => {
      const allRuns = repo.pullRequests.flatMap((pr) => pr.pipelineRuns);
      allRuns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const latestRun = allRuns[0];
      const latestTrustScore = latestRun?.trustScore?.score ?? null;

      return {
        id: repo.id,
        githubId: repo.githubId,
        owner: repo.owner,
        name: repo.name,
        fullName: repo.fullName,
        createdAt: repo.createdAt,
        updatedAt: repo.updatedAt,
        pullRequestCount: repo.pullRequests.length,
        totalPipelineRuns: allRuns.length,
        latestTrustScore,
        latestRunStatus: latestRun?.status ?? null,
      };
    });

    return NextResponse.json({ repositories: formattedRepos }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
