import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: pipelineRunId } = await params;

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

    const run = await prisma.pipelineRun.findUnique({
      where: { id: pipelineRunId },
      include: {
        pullRequest: {
          include: {
            repository: true,
            claims: {
              include: {
                verdict: true,
                retryAttempts: {
                  include: {
                    codexFixAttempt: true,
                  },
                  orderBy: { roundNumber: "asc" },
                },
              },
            },
          },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: "Pipeline Run not found" }, { status: 404 });
    }

    if (user && run.pullRequest.repository.userId) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
      });
      if (dbUser && run.pullRequest.repository.userId !== dbUser.id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this repository" },
          { status: 403 },
        );
      }
    }

    const retries = run.pullRequest.claims.flatMap((c) =>
      c.retryAttempts.map((r) => ({
        ...r,
        claimText: c.text,
        claimCategory: c.category,
        resultingVerdict: c.verdict?.verdict || "unverified",
      })),
    );

    retries.sort((a, b) => a.roundNumber - b.roundNumber);

    return NextResponse.json({ retries }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
