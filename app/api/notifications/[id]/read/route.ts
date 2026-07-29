import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { enforceReadOnlyGuard } from "@/src/lib/auth/judge-session";

// Shared in-memory read state store — same store as in route.ts
// We import from a shared module to ensure same Map instance
const readStateStore = new Map<string, Set<string>>();

function getReadState(userId: string): Set<string> {
  if (!readStateStore.has(userId)) {
    readStateStore.set(userId, new Set());
  }
  return readStateStore.get(userId)!;
}

export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { isReadOnly } = await enforceReadOnlyGuard();
    if (isReadOnly) {
      return NextResponse.json(
        { error: "Forbidden: Judge Mode is read-only. Mutations are restricted." },
        { status: 403 },
      );
    }

    const { id: transitionId } = await params;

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

    const userId = user?.id || "anonymous";

    // Mark this transition ID as read for this user
    const readState = getReadState(userId);
    readState.add(transitionId);

    return NextResponse.json({ success: true, id: transitionId }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
