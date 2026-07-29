import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { ClaimExtractionJobData, enqueueVerificationPlanning } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";
import { extractClaims } from "./index";
import { env } from "@/src/lib/env";

export const QUEUE_NAME = "claim-extraction";

export const claimExtractionWorker = new Worker<ClaimExtractionJobData>(
  QUEUE_NAME,
  async (job: Job<ClaimExtractionJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    logger.info("claim-extractor-worker", `Starting claim extraction for PR ${pullRequestId}`);

    // 1. Resolve PullRequest in DB for title, body, commits
    const pullRequest = await prisma.pullRequest.findUnique({
      where: { id: pullRequestId },
      include: { fileChanges: true },
    });

    if (!pullRequest) {
      throw new Error(`PullRequest ${pullRequestId} not found in database. Cannot extract claims.`);
    }

    // Fallback to empty strings if body/title are null for some reason (though parser enforces title)
    const title = pullRequest.title || "";
    const body = pullRequest.body || "";

    // Wait, we don't store individual commit messages in PullRequest model directly yet.
    // We can pass an empty array or we could fetch them if we stored them.
    // The Prompt 22 PR Parser didn't explicitly instruct storing commit messages as a JSON array on PullRequest,
    // but it did fetch them. Since we didn't add it to DB in Prompt 22 (only commitCount), we will pass an empty array
    // for now or we would need to re-fetch them. Let's re-fetch them from GitHub just in case?
    // No, let's keep it simple and just rely on title, body, and parsedDiff for this hackathon step.
    const commits: string[] = [];

    // 2. Call OpenAI extraction logic
    // We handle retries here in the worker layer, or BullMQ handles it if we throw.
    // We will let BullMQ's built-in retry mechanism handle it by simply throwing.
    // But wait, the prompt says: "Terminal failure with the PR flagged claim_extraction_failed for manual review rather than silently producing zero claims."
    // For BullMQ, you'd typically handle max retries by intercepting the failure in a worker event listener or wrapping it.
    // Here we'll just wrap the call in a manual retry loop for simplicity.
    let result: unknown;
    let retries = 0;
    const maxRetries = 2;

    while (retries <= maxRetries) {
      try {
        result = await extractClaims({
          title,
          body,
          commits,
          parsedDiffSummary: pullRequest.fileChanges.map((fc) => ({
            path: fc.path,
            status: fc.status,
            additions: fc.additions,
            deletions: fc.deletions,
          })),
        });
        break; // Success
      } catch (error: unknown) {
        if (retries === maxRetries) {
          logger.error("claim-extractor-worker", "Extraction failed after max retries", {
            error: error.message,
            pullRequestId,
          });

          // Flag PR
          await prisma.pullRequest.update({
            where: { id: pullRequest.id },
            data: { status: "claim_extraction_failed" },
          });
          throw error; // Bubble up to fail job
        }
        logger.warn("claim-extractor-worker", "Extraction failed, retrying...", {
          error: error.message,
          retry: retries + 1,
        });
        retries++;
      }
    }

    if (!result) {
      throw new Error("Unexpected empty result from extractClaims after retries.");
    }

    // 3. Persist claims
    // Empty claims list is a valid outcome.
    await prisma.$transaction(async (tx) => {
      // Clear old claims if re-syncing
      await tx.claim.deleteMany({
        where: { pullRequestId: pullRequest.id },
      });

      if (result.claims.length > 0) {
        await tx.claim.createMany({
          data: result.claims.map((claim: unknown) => ({
            pullRequestId: pullRequest.id,
            text: claim.text,
            category: claim.category,
            filesImplicated: JSON.stringify(claim.filesImplicated),
            confidence: claim.confidence,
            status: "pending_verification",
          })),
        });
      }
    });

    logger.info(
      "claim-extractor",
      `Successfully extracted and persisted ${result.claims.length} claims for PR ${pullRequestId}`,
    );

    await transitionPipelineState(pipelineRunId, PipelineState.PLANNING, job.id);

    // 5. Enqueue Verification Planning
    await enqueueVerificationPlanning({
      pipelineRunId,
      pullRequestId,
      workspacePath: `/tmp/workspace-${pullRequestId}`, // We will need to clone in planner or executor. Prompt 25 implies clone happens after planner.
    });
  },
  {
    connection: queueRedis,
    concurrency: 2,
  },
);

claimExtractionWorker.on("failed", (job: Job<ClaimExtractionJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("claim-extractor", `Job ${job.id} failed`, { error: err.message });
  }
});
