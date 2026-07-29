import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { enforceReadOnlyGuard } from "@/src/lib/auth/judge-session";

// In-memory persistent preferences fallback store for session
const userPreferencesStore = new Map<string, Record<string, boolean>>();

export async function GET() {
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

    const userId = user?.id || "default_user";
    const prefs = userPreferencesStore.get(userId) || {
      emailOnVerdict: true,
      webhookNotifications: true,
      retryAlerts: true,
      weeklyDigest: false,
    };

    return NextResponse.json({ preferences: prefs }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { isReadOnly } = await enforceReadOnlyGuard();
    if (isReadOnly) {
      return NextResponse.json(
        { error: "Forbidden: Judge Mode is read-only. Mutations are restricted." },
        { status: 403 },
      );
    }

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

    const body = await req.json();
    const userId = user?.id || "default_user";

    const current = userPreferencesStore.get(userId) || {
      emailOnVerdict: true,
      webhookNotifications: true,
      retryAlerts: true,
      weeklyDigest: false,
    };

    const updated = { ...current, ...body };
    userPreferencesStore.set(userId, updated);

    return NextResponse.json({ preferences: updated }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
