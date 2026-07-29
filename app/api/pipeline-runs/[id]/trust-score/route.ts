import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { prisma } from "@/src/lib/db/client";
import { env } from "@/src/lib/env";
import { SCORE_NO_CLAIMS } from "@/src/lib/trust-score/formula";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pipelineRun = await prisma.pipelineRun.findUnique({
    where: { id: params.id },
    include: {
      pullRequest: { include: { repository: true } },
      trustScore: true,
    },
  });

  if (!pipelineRun) {
    return NextResponse.json({ error: "Pipeline run not found" }, { status: 404 });
  }

  // Ownership check: user must own the repository
  const repoOwner = pipelineRun.pullRequest.repository;
  const dbUser = await prisma.user.findUnique({ where: { supabaseUserId: user.id } });
  if (!dbUser || repoOwner.userId !== dbUser.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!pipelineRun.trustScore) {
    return NextResponse.json(
      { error: "Trust score not yet computed", pipelineStatus: pipelineRun.status },
      { status: 202 },
    );
  }

  const ts = pipelineRun.trustScore;

  return NextResponse.json({
    pipelineRunId: params.id,
    score: ts.score,
    status: ts.score === SCORE_NO_CLAIMS ? "no_claims_to_verify" : "scored",
    breakdown: ts.breakdown,
    computedAt: ts.createdAt,
  });
}
