import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { RetryRoundCard, RetryRoundItem } from "@/components/verdict/retry/retry-round-card";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface PRRetriesPageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PRRetriesPage({ params }: PRRetriesPageProps) {
  const { repo: repoParam, number: numberParam } = await params;
  const decodedRepo = decodeURIComponent(repoParam);
  const prNumber = parseInt(numberParam, 10);

  if (isNaN(prNumber)) {
    notFound();
  }

  const { session } = await getSession();

  let userId: string | null = null;
  if (session?.user) {
    const dbUser = await prisma.user.findUnique({
      where: { supabaseUserId: session.user.id },
    });
    if (dbUser) {
      userId = dbUser.id;
    }
  }

  const pullRequest = await prisma.pullRequest.findFirst({
    where: {
      number: prNumber,
      repository: {
        OR: [{ fullName: decodedRepo }, { name: decodedRepo }],
        ...(userId ? { userId } : {}),
      },
    },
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
  });

  if (!pullRequest) {
    notFound();
  }

  const allRetries: RetryRoundItem[] = pullRequest.claims.flatMap((c) =>
    c.retryAttempts.map((r) => ({
      id: r.id,
      roundNumber: r.roundNumber,
      claimText: c.text,
      fixRequest: r.fixRequest,
      resultingVerdict: c.verdict?.verdict || "unverified",
      createdAt: r.createdAt,
      codexFixAttempt: r.codexFixAttempt,
    })),
  );

  allRetries.sort((a, b) => a.roundNumber - b.roundNumber);

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">Retry History</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Title Header */}
        <div className="border-b border-hairline pb-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-sm">
          <div>
            <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
              CODEX AUTONOMOUS RETRY HISTORY ({allRetries.length})
            </h1>
            <p className="text-caption-md text-mute mt-[2px]">
              Full audit trail of automated repair invocations, unified diff patches, and
              re-verifications.
            </p>
          </div>
        </div>

        {allRetries.length === 0 ? (
          <EmptyState
            icon="✅"
            heading="No Retry Invocations Required"
            body={`All claims for PR #${pullRequest.number} passed initial empirical verification without needing Codex automated fixes.`}
            variant="page"
          />
        ) : (
          <div className="space-y-section">
            {allRetries.map((retry) => (
              <RetryRoundCard
                key={retry.id}
                retry={retry}
                repoFullName={pullRequest.repository.fullName}
                prNumber={pullRequest.number}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
