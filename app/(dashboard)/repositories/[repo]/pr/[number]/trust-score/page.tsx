import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { calculateTrustScore, ClaimSummary } from "@/src/lib/trust-score/calculator";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { ScoreHero } from "@/components/verdict/trust-score/score-hero";
import { FormulaExplainer } from "@/components/verdict/trust-score/formula-explainer";
import {
  VerdictBreakdownRow,
  ClaimBreakdownItem,
} from "@/components/verdict/trust-score/verdict-breakdown-row";

interface TrustScorePageProps {
  params: Promise<{
    repo: string;
    number: string;
  }>;
}

export default async function TrustScorePage({ params }: TrustScorePageProps) {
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
        include: {
          trustScore: true,
        },
      },
      claims: {
        include: {
          verdict: true,
          retryAttempts: true,
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const latestRun = pullRequest.pipelineRuns[0];
  const trustScoreRecord = latestRun?.trustScore;

  // Prepare claims for calculator
  const claimSummaries: ClaimSummary[] = pullRequest.claims.map((c) => ({
    claimId: c.id,
    verdict: (c.verdict?.verdict?.toLowerCase() as any) || null,
    claimStatus: c.status,
    retryRounds: c.retryAttempts.length,
  }));

  const calculatedResult = calculateTrustScore(claimSummaries);
  const score = trustScoreRecord ? trustScoreRecord.score : calculatedResult.score;

  // Build verdict mix string
  const confirmedCount = pullRequest.claims.filter(
    (c) => c.verdict?.verdict?.toLowerCase() === "confirmed" && c.retryAttempts.length === 0,
  ).length;

  const retriedCount = pullRequest.claims.filter(
    (c) => c.verdict?.verdict?.toLowerCase() === "confirmed" && c.retryAttempts.length > 0,
  ).length;

  const contradictedCount = pullRequest.claims.filter(
    (c) => c.verdict?.verdict?.toLowerCase() === "contradicted",
  ).length;

  const verdictMix = `${confirmedCount} confirmed clean · ${retriedCount} retried & fixed · ${contradictedCount} contradicted`;

  // Build claim breakdown items for UI
  const breakdownItems: ClaimBreakdownItem[] = pullRequest.claims.map((c) => {
    const calcBreakdown = calculatedResult.breakdown.claims.find((cb) => cb.claimId === c.id);
    return {
      id: c.id,
      text: c.text,
      category: c.category,
      verdictStatus: c.verdict?.verdict || c.status,
      retryRounds: c.retryAttempts.length,
      baseWeight: calcBreakdown?.baseWeight ?? 1.0,
      retryPenalty: calcBreakdown?.retryPenalty ?? 0.0,
      achievedPoints: calcBreakdown?.achievedPoints ?? 1.0,
    };
  });

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} /{" "}
          <span className="text-ink font-medium">Trust Score</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Hero Section */}
        <ScoreHero
          score={score < 0 ? 0 : score}
          verdictMix={verdictMix}
          repoFullName={pullRequest.repository.fullName}
          prNumber={pullRequest.number}
        />

        {/* Formula Explainer Section */}
        <FormulaExplainer />

        {/* Verdict Breakdown Table */}
        <VerdictBreakdownRow claims={breakdownItems} />
      </main>

      <Footer />
    </div>
  );
}
