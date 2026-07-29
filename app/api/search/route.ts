import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";
import { checkRateLimit, createRateLimitResponse } from "@/src/lib/rate-limit/limiter";

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateLimit = await checkRateLimit(`rate-limit:search:${ip}`, {
      maxRequests: 30, // 30 requests per minute
      windowMs: 60000,
    });

    if (!rateLimit.allowed) {
      return createRateLimitResponse(rateLimit.resetSeconds);
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim() || "";

    if (!query) {
      return NextResponse.json({
        repositories: [],
        pullRequests: [],
        claims: [],
      });
    }

    // Authenticate user via Supabase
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

    // Strict user scoping via repository ownership
    const repoWhere = userId
      ? { userId, fullName: { contains: query, mode: "insensitive" as const } }
      : { fullName: { contains: query, mode: "insensitive" as const } };

    const prWhere = userId
      ? {
          repository: { userId },
          OR: [
            { title: { contains: query, mode: "insensitive" as const } },
            { authorLogin: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {
          OR: [
            { title: { contains: query, mode: "insensitive" as const } },
            { authorLogin: { contains: query, mode: "insensitive" as const } },
          ],
        };

    const claimWhere = userId
      ? {
          pullRequest: { repository: { userId } },
          OR: [
            { text: { contains: query, mode: "insensitive" as const } },
            { category: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {
          OR: [
            { text: { contains: query, mode: "insensitive" as const } },
            { category: { contains: query, mode: "insensitive" as const } },
          ],
        };

    const [repositories, pullRequests, claims] = await Promise.all([
      prisma.repository.findMany({
        where: repoWhere,
        take: 5,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.pullRequest.findMany({
        where: prWhere,
        include: {
          repository: true,
          pipelineRuns: {
            take: 1,
            orderBy: { createdAt: "desc" },
            include: { trustScore: true },
          },
        },
        take: 5,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.claim.findMany({
        where: claimWhere,
        include: {
          pullRequest: {
            include: { repository: true },
          },
          verdict: true,
        },
        take: 5,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const formattedPRs = pullRequests.map((pr) => ({
      id: pr.id,
      number: pr.number,
      title: pr.title,
      authorLogin: pr.authorLogin,
      repoFullName: pr.repository.fullName,
      status: pr.pipelineRuns[0]?.status || pr.status,
      trustScore: pr.pipelineRuns[0]?.trustScore?.score,
      href: `/repositories/${encodeURIComponent(pr.repository.fullName)}/pr/${pr.number}`,
    }));

    const formattedClaims = claims.map((claim) => ({
      id: claim.id,
      text: claim.text,
      category: claim.category,
      verdictStatus: claim.verdict?.verdict || claim.status,
      prNumber: claim.pullRequest.number,
      repoFullName: claim.pullRequest.repository.fullName,
      href: `/repositories/${encodeURIComponent(claim.pullRequest.repository.fullName)}/pr/${claim.pullRequest.number}/claims/${claim.id}`,
    }));

    const formattedRepos = repositories.map((repo) => ({
      id: repo.id,
      fullName: repo.fullName,
      ownerLogin: repo.owner,
      name: repo.name,
      href: `/repositories/${encodeURIComponent(repo.fullName)}`,
    }));

    return NextResponse.json(
      {
        repositories: formattedRepos,
        pullRequests: formattedPRs,
        claims: formattedClaims,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
