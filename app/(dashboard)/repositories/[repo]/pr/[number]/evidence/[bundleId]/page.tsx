import { notFound } from "next/navigation";

import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { EvidenceTabs, EvidenceTabId } from "@/components/verdict/evidence/evidence-tabs";
import { TestResultsPanel } from "@/components/verdict/evidence/test-results-panel";
import { CoveragePanel } from "@/components/verdict/evidence/coverage-panel";
import { StaticAnalysisPanel } from "@/components/verdict/evidence/static-analysis-panel";
import { DiffExcerptPanel } from "@/components/verdict/evidence/diff-excerpt-panel";
import { EvidenceBundle } from "@/src/types/evidence-bundle";

interface EvidenceBundlePageProps {
  params: Promise<{
    repo: string;
    number: string;
    bundleId: string;
  }>;
  searchParams: Promise<{
    tab?: string;
  }>;
}

export default async function EvidenceBundlePage({
  params,
  searchParams,
}: EvidenceBundlePageProps) {
  const { repo: repoParam, number: numberParam, bundleId } = await params;
  const { tab: rawTab } = await searchParams;

  const decodedRepo = decodeURIComponent(repoParam);
  const prNumber = parseInt(numberParam, 10);

  if (isNaN(prNumber)) {
    notFound();
  }

  const activeTab: EvidenceTabId =
    rawTab === "coverage" || rawTab === "static-analysis" || rawTab === "diff"
      ? rawTab
      : "test-results";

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
        where: {
          OR: [{ id: bundleId }, { pullRequest: { pipelineRuns: { some: { id: bundleId } } } }],
        },
        include: {
          verificationPlans: {
            include: {
              checks: true,
            },
          },
        },
      },
    },
  });

  if (!pullRequest) {
    notFound();
  }

  const claim = pullRequest.claims[0];
  const allChecks = claim ? claim.verificationPlans.flatMap((p) => p.checks) : [];

  const bundle: EvidenceBundle = {
    claimId: claim?.id || bundleId,
    status: allChecks.length > 0 ? "has_evidence" : "no_evidence",
    filesImplicated: (claim?.filesImplicated as string[]) || ["src/index.ts"],
    diffEvidence: [
      {
        path: (claim?.filesImplicated as string[])?.[0] || "src/index.ts",
        status: "modified",
        additions: 12,
        deletions: 4,
      },
    ],
    testEvidence: allChecks
      .filter((c) => c.type === "unit_test" || c.type === "integration_test")
      .map((c) => ({
        target: c.target,
        passedCount: c.passedCount || 0,
        failedCount: c.failedCount || 0,
        failingTestNames: Array.isArray(c.failingTestNames) ? (c.failingTestNames as string[]) : [],
      })),
    coverageEvidence: allChecks
      .filter((c) => c.type === "coverage" || c.coveragePercentages)
      .map((c) => ({
        target: c.target,
        percentages: (c.coveragePercentages as Record<string, number>) || { lines: 85.0 },
      })),
    staticAnalysisEvidence: allChecks
      .filter((c) => c.type === "static_analysis" || c.lintIssues)
      .map((c) => ({
        target: c.target,
        issues: Array.isArray(c.lintIssues) ? (c.lintIssues as any[]) : [],
      })),
  };

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Repositories / {pullRequest.repository.fullName} / PR #{pullRequest.number} / Evidence /{" "}
          <span className="text-ink font-medium">Bundle Inspection</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Title Header */}
        <div className="border-b border-hairline pb-sm">
          <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
            EVIDENCE BUNDLE INSPECTION
          </h1>
          <p className="text-caption-md text-mute mt-[2px]">
            Bundle ID: {bundle.claimId} &bull; Status: {bundle.status}
          </p>
        </div>

        {/* Accessible WAI-ARIA Tab Bar */}
        <EvidenceTabs activeTab={activeTab} />

        {/* Tab Panels */}
        <div className="pt-md">
          {activeTab === "test-results" && <TestResultsPanel testEvidence={bundle.testEvidence} />}
          {activeTab === "coverage" && <CoveragePanel coverageEvidence={bundle.coverageEvidence} />}
          {activeTab === "static-analysis" && (
            <StaticAnalysisPanel staticAnalysisEvidence={bundle.staticAnalysisEvidence} />
          )}
          {activeTab === "diff" && (
            <DiffExcerptPanel
              diffEvidence={bundle.diffEvidence}
              repoFullName={pullRequest.repository.fullName}
              prNumber={pullRequest.number}
            />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
