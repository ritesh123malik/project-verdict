import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const pipelineRunId = params.id;

    // Auth check (Supabase)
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

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify ownership
    const run = await prisma.pipelineRun.findUnique({
      where: { id: pipelineRunId },
      include: {
        pullRequest: { include: { repository: true } },
        stateTransitions: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!run) {
      return NextResponse.json({ error: "Pipeline Run not found" }, { status: 404 });
    }

    // Check if the current user owns the repository that this PR belongs to.
    // In our schema, Repository has a userId mapping to Supabase auth.users(id).
    if (run.pullRequest.repository.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ pipelineRun: run }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
