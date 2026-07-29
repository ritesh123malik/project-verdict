import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/db/client";

// In-memory read-state store per user (persists in-process)
// Keyed by userId -> Set of transitionIds marked read
const readStateStore = new Map<string, Set<string>>();

function getReadState(userId: string): Set<string> {
  if (!readStateStore.has(userId)) {
    readStateStore.set(userId, new Set());
  }
  return readStateStore.get(userId)!;
}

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

    const userId = user?.id || "anonymous";

    // Fetch user's repositories to scope transitions
    let repositoryIds: string[] = [];
    if (user) {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: user.id },
        include: {
          repositories: {
            select: { id: true, fullName: true },
          },
        },
      });

      if (dbUser) {
        repositoryIds = dbUser.repositories.map((r) => r.id);
      }
    }

    // Fetch PipelineStateTransitions of interest for user's repos
    // We look for completions, retrying, and verified transitions
    const NOTIFICATION_STATES = [
      "completed",
      "verified",
      "retrying",
      "failed",
      "COMPLETED",
      "VERIFIED",
      "RETRYING",
      "FAILED",
    ];

    let transitions: unknown[] = [];

    if (repositoryIds.length > 0) {
      const pipelineRuns = await prisma.pipelineRun.findMany({
        where: {
          pullRequest: {
            repositoryId: { in: repositoryIds },
          },
        },
        include: {
          pullRequest: {
            include: {
              repository: true,
            },
          },
          stateTransitions: {
            where: {
              toState: { in: NOTIFICATION_STATES },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 50,
      });

      transitions = pipelineRuns.flatMap((run) =>
        run.stateTransitions.map((t) => ({
          id: t.id,
          runId: run.id,
          prNumber: run.pullRequest.number,
          repoFullName: run.pullRequest.repository.fullName,
          toState: t.toState,
          createdAt: t.createdAt,
        })),
      );
    }

    const readState = getReadState(userId);

    const notifications = transitions.map((t) => ({
      id: t.id,
      type: mapStateToType(t.toState),
      title: buildNotificationTitle(t),
      prNumber: t.prNumber,
      repoFullName: t.repoFullName,
      runId: t.runId,
      href: `/repositories/${encodeURIComponent(t.repoFullName)}/pr/${t.prNumber}`,
      timestamp: t.createdAt,
      read: readState.has(t.id),
    }));

    const unreadCount = notifications.filter((n) => !n.read).length;

    return NextResponse.json({ notifications, unreadCount }, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function mapStateToType(state: string): string {
  const s = state.toLowerCase();
  if (s === "completed" || s === "verified") return "completed";
  if (s === "retrying") return "retry";
  if (s === "failed") return "failed";
  return "info";
}

function buildNotificationTitle(t: {
  toState: string;
  repoFullName: string;
  prNumber: number;
}): string {
  const s = t.toState.toLowerCase();
  const label = `${t.repoFullName} PR #${t.prNumber}`;
  if (s === "completed" || s === "verified") {
    return `Pipeline complete: ${label}`;
  }
  if (s === "retrying") {
    return `Codex retry triggered: ${label}`;
  }
  if (s === "failed") {
    return `Pipeline failed: ${label}`;
  }
  return `Status update: ${label}`;
}
