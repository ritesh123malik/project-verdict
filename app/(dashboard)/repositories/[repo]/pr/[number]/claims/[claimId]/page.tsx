import Link from "next/link";
import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { ClaimHeader } from "@/components/verdict/claims/claim-header";
import { ExplanationProse } from "@/components/verdict/claims/explanation-prose";
import {
  EvidenceReferenceList,
  EvidenceReferenceItem,
} from "@/components/verdict/claims/evidence-reference-list";

interface ClaimDetailPageProps {
  params: Promise<{
    repo: string;
    number: string;
    claimId: string;
  }>;
}

export default async function ClaimDetailPage({ params }: ClaimDetailPageProps) {
  const { repo: repoParam, number: numberParam, claimId } = await params;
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

  const claim = await prisma.claim.findFirst({
    where: {
      id: claimId,
      pullRequest: {
        number: prNumber,
        repository: {
          OR: [{ fullName: decodedRepo }, { name: decodedRepo }],
          ...(userId ? { userId } : {}),
        },
      },
    },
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
    notFound();
  }

  const latestRun = claim.pullRequest.pipelineRuns[0];
  if (!latestRun) {
    return (
      <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
        <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />
        <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-body-strong font-heading text-ink uppercase mb-sm">
              No Pipeline Run Found
            </h2>
            <p className="text-body-base text-mute">
              This claim has no associated pipeline run data yet.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }
  const pipelineRunId = latestRun.id;
  // Build evidence reference items from verification checks
  const evidenceRefs: EvidenceReferenceItem[] = claim.verificationPlans.flatMap((plan) =>
    plan.checks.map((check) => {
      const run = check.verificationRuns[0];
      return {
        checkId: check.id,
        checkType: check.type,
        target: check.target,
        evidenceSnippet: run?.stdoutSummary || check.rationale,
        passed: (check.failedCount || 0) === 0 && check.status !== "failed",
      };
    }),
  );

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {claim.pullRequest.repository.fullName} / PR #{claim.pullRequest.number} /
          Claims / <span className="text-ink font-medium">Claim Inspection</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Claim Header Section */}
        <ClaimHeader
          claimText={claim.text}
          category={claim.category}
          confidence={claim.confidence}
          verdict={claim.verdict?.verdict || claim.status}
          prNumber={claim.pullRequest.number}
          repoFullName={claim.pullRequest.repository.fullName}
        />

        {/* Explanation Prose Section */}
        <ExplanationProse
          explanation={claim.verdict?.explanation}
          confidence={claim.verdict?.confidence}
        />

        {/* Evidence References Section */}
        <EvidenceReferenceList pipelineRunId={pipelineRunId} references={evidenceRefs} />

        {/* Retry Link Section if retried */}
        {claim.retryAttempts.length > 0 && (
          <div className="bg-soft-cloud p-lg border border-hairline flex items-center justify-between font-body">
            <div>
              <div className="text-body-strong text-ink font-heading uppercase">
                Codex Repair Attempt ({claim.retryAttempts.length} Round
                {claim.retryAttempts.length > 1 ? "s" : ""})
              </div>
              <p className="text-caption-md text-mute">
                This claim failed initial verification and was re-evaluated after Codex applied an
                automated patch.
              </p>
            </div>
            <Link
              href={`/dashboard/runs/${pipelineRunId}/retries`}
              className="text-body-strong text-ink hover:underline font-ui text-caption-md shrink-0"
            >
              Inspect Codex Patch &rarr;
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
