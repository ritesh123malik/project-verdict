import Link from "next/link";
import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { VerdictBadge } from "@/components/verdict/claims/verdict-badge";
import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface ClaimsPageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PRClaimsPage({ params }: ClaimsPageProps) {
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
      pipelineRuns: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      claims: {
        include: {
          verdict: true,
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">Claims</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        <div className="flex items-center justify-between border-b border-hairline pb-sm">
          <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
            EXTRACTED CLAIMS ({pullRequest.claims.length})
          </h1>
        </div>

        {pullRequest.claims.length === 0 ? (
          <EmptyState
            icon="📝"
            heading="No Claims Extracted"
            body="This pull request does not contain extractable natural language claim statements."
            variant="page"
          />
        ) : (
          <div className="space-y-md">
            {pullRequest.claims.map((claim) => (
              <Link
                key={claim.id}
                href={`/repositories/${encodeURIComponent(pullRequest.repository.fullName)}/pr/${pullRequest.number}/claims/${claim.id}`}
                className="block group"
              >
                <div className="bg-soft-cloud p-lg border border-hairline group-hover:border-ink transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-md">
                  <div className="space-y-xs max-w-[800px]">
                    <div className="flex items-center gap-xs">
                      <Badge
                        variant="outline"
                        className="uppercase text-[11px] bg-canvas text-ink px-xs py-[1px] font-ui"
                      >
                        {claim.category}
                      </Badge>
                      <span className="text-caption-sm text-mute">
                        Confidence: {(claim.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="text-heading-md font-heading text-ink group-hover:underline">
                      &ldquo;{claim.text}&rdquo;
                    </div>
                  </div>

                  <div className="flex items-center gap-md shrink-0">
                    <VerdictBadge verdict={claim.verdict?.verdict || claim.status} />
                    <span className="text-caption-md text-ink group-hover:underline font-ui">
                      Inspect &rarr;
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
