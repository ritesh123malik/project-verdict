import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { EvidenceHeader } from "@/components/verdict/evidence/evidence-header";
import { TestSuiteSummaryCard } from "@/components/verdict/evidence/test-suite-summary-card";
import { CoverageSummaryTable } from "@/components/verdict/evidence/coverage-summary-table";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface PREvidencePageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function PREvidencePage({ params }: PREvidencePageProps) {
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
          verificationPlans: {
            include: {
              checks: {
                include: {
                  verificationRuns: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const allChecks = pullRequest.claims.flatMap((c) => c.verificationPlans.flatMap((p) => p.checks));

  const passedCount = allChecks.reduce((acc, c) => acc + (c.passedCount || 0), 0);
  const failedCount = allChecks.reduce((acc, c) => acc + (c.failedCount || 0), 0);

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">Evidence Trail</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Evidence Header */}
        <EvidenceHeader
          repoFullName={pullRequest.repository.fullName}
          prNumber={pullRequest.number}
          totalChecks={allChecks.length}
          passedCount={passedCount}
          failedCount={failedCount}
        />

        {/* Test Suites List */}
        <section className="space-y-md">
          <div className="flex items-center justify-between border-b border-hairline pb-sm">
            <h2 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
              EXECUTED TEST CHECKS ({allChecks.length})
            </h2>
          </div>

          {allChecks.length === 0 ? (
            <EmptyState
              icon="🧪"
              heading="No Empirical Evidence Collected Yet"
              body="Evidence collection checks run automatically during pipeline execution."
              variant="page"
            />
          ) : (
            <div className="space-y-lg">
              {allChecks.map((check) => (
                <TestSuiteSummaryCard key={check.id} check={check} />
              ))}
            </div>
          )}
        </section>

        {/* Code Coverage Summary */}
        <CoverageSummaryTable checks={allChecks} />
      </main>

      <Footer />
    </div>
  );
}
