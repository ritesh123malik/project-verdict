import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "12", 10), 50);
    const offset = Math.max(parseInt(searchParams.get("offset") || "0", 10), 0);

    // Auth check via Supabase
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

    // In local dev/demo mode, if no active session cookie is present, fallback to fetching recent runs
    let userId: string | null = null;
    if (user) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
      });
      if (dbUser) {
        userId = dbUser.id;
      }
    }

    // Where clause for user repository scoping
    const whereClause = userId ? { pullRequest: { repository: { userId } } } : {};

    // Fetch total count and bounded list
    const [totalRuns, runs] = await Promise.all([
      prisma.pipelineRun.count({ where: whereClause }),
      prisma.pipelineRun.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        include: {
          pullRequest: {
            include: {
              repository: true,
            },
          },
          trustScore: true,
        },
      }),
    ]);

    // Compute Summary Stats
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

    return NextResponse.json(
      {
        runs,
        pagination: {
          total: totalRuns,
          limit,
          offset,
        },
        stats: {
          activeRunsCount,
          avgTrustScore,
          weeklyVerificationCount,
        },
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
