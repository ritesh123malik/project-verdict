import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";
import { enforceReadOnlyGuard } from "@/src/lib/auth/judge-session";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { isReadOnly } = await enforceReadOnlyGuard();
    if (isReadOnly) {
      return NextResponse.json(
        { error: "Forbidden: Judge Mode is read-only. Mutations are restricted." },
        { status: 403 },
      );
    }

    const { id: repoId } = await params;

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

    const repository = await prisma.repository.findUnique({
      where: { id: repoId },
    });

    if (!repository) {
      return NextResponse.json({ error: "Repository not found" }, { status: 404 });
    }

    if (user && repository.userId) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
      });
      if (dbUser && repository.userId !== dbUser.id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this repository" },
          { status: 403 },
        );
      }
    }

    // Delete repository — cascading delete removes linked PRs, Claims, VerificationPlans
    await prisma.repository.delete({
      where: { id: repoId },
    });

    return NextResponse.json(
      { success: true, message: `Repository ${repository.fullName} disconnected.` },
      { status: 200 },
    );
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
