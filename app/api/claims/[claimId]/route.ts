import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ claimId: string }> }) {
  try {
    const { claimId } = await params;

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

    const claim = await prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        verdict: true,
        pullRequest: {
          include: {
            repository: true,
            pipelineRuns: {
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
        verificationPlans: {
          include: {
            checks: {
              include: {
                verificationRuns: true,
              },
            },
          },
        },
        retryAttempts: {
          include: {
            codexFixAttempt: true,
          },
          orderBy: { roundNumber: "asc" },
        },
      },
    });

    if (!claim) {
      return NextResponse.json({ error: "Claim not found" }, { status: 404 });
    }

    // Verify ownership if user is authenticated
    if (user && claim.pullRequest.repository.userId) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
      });
      if (dbUser && claim.pullRequest.repository.userId !== dbUser.id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this repository" },
          { status: 403 },
        );
      }
    }

    return NextResponse.json({ claim }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
