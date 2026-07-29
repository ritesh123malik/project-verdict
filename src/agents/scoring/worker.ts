import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { ScoringJobData } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";
import { calculateTrustScore, ClaimSummary } from "@/src/lib/trust-score/calculator";
import { SCORE_NO_CLAIMS } from "@/src/lib/trust-score/formula";
import { postTrustScoreToPR } from "@/src/lib/github/post-status";

export const QUEUE_NAME = "scoring";

export const scoringWorker = new Worker<ScoringJobData>(
  QUEUE_NAME,
  async (job: Job<ScoringJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    logger.info("scoring-worker", `Computing trust score for pipeline run ${pipelineRunId}`);

    // Load all claims with their verdicts and retry history
    const claims = await prisma.claim.findMany({
      where: { pullRequestId },
      include: {
        verdict: true,
        retryAttempts: true,
      },
    });

    // Map DB records → calculator input. Deterministic, no AI.
    const claimSummaries: ClaimSummary[] = claims.map((claim) => ({
      claimId: claim.id,
      verdict: (claim.verdict?.verdict ?? null) as ClaimSummary["verdict"],
      claimStatus: claim.status,
      retryRounds: claim.retryAttempts.length,
    }));

    const result = calculateTrustScore(claimSummaries);

    logger.info("scoring-worker", `Score computed: ${result.score} (${result.status})`, {
      pipelineRunId,
      claimCount: claimSummaries.length,
    });

    // Persist the TrustScore
    await prisma.trustScore.upsert({
      where: { pipelineRunId },
      update: {
        score: result.score,
        breakdown: result.breakdown as any,
      },
      create: {
        pipelineRunId,
        score: result.score,
        breakdown: result.breakdown as any,
      },
    });

    // Optionally post back to GitHub for a visible check on the PR
    const pullRequest = await prisma.pullRequest.findUnique({
      where: { id: pullRequestId },
      include: { repository: true },
    });

    if (pullRequest) {
      const claimLines = result.breakdown.claims
        .map(
          (c) =>
            `- Claim \`${c.claimId}\`: ${c.achievedPoints.toFixed(2)}/${c.baseWeight.toFixed(1)} pts`,
        )
        .join("\n");

      const summary =
        result.status === "no_claims_to_verify"
          ? "No verifiable claims found in this PR."
          : `**Trust Score: ${result.score}/100**\n\n${claimLines}`;

      await postTrustScoreToPR({
        owner: pullRequest.repository.owner,
        repo: pullRequest.repository.name,
        pullNumber: pullRequest.number,
        sha: pullRequest.headSha ?? pullRequest.number.toString(),
        score: result.score,
        status: result.status,
        summary,
      });
    }

    // Transition to complete — terminal state
    await transitionPipelineState(pipelineRunId, PipelineState.COMPLETE, job.id);

    logger.info("scoring-worker", `Pipeline run ${pipelineRunId} marked COMPLETE`);
  },
  {
    connection: queueRedis,
    concurrency: 3, // Scoring is cheap arithmetic — higher concurrency is fine
  },
);

scoringWorker.on("failed", (job: Job<ScoringJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("scoring-worker", `Job ${job.id} failed`, { error: err.message });
  }
});
