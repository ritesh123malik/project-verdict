import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { EvidenceCollectionJobData, enqueueEvaluation } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { collectEvidenceForClaim } from "./index";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";

export const QUEUE_NAME = "evidence-collection";

export const evidenceCollectionWorker = new Worker<EvidenceCollectionJobData>(
  QUEUE_NAME,
  async (job: Job<EvidenceCollectionJobData>) => {
    const { pipelineRunId, verificationCheckId } = job.data;

    logger.info(
      "evidence-collection",
      `Received collection trigger for check ${verificationCheckId}`,
    );

    // 1. Fetch the pullRequestId via the check
    const check = await prisma.verificationCheck.findUniqueOrThrow({
      where: { id: verificationCheckId },
      include: {
        plan: {
          include: {
            claim: true,
          },
        },
      },
    });

    const pullRequestId = check.plan.claim.pullRequestId;

    // 2. See if there are any pending or running checks for this PR
    const pendingChecksCount = await prisma.verificationCheck.count({
      where: {
        plan: {
          claim: { pullRequestId },
        },
        status: { in: ["pending", "running"] },
      },
    });

    if (pendingChecksCount > 0) {
      logger.info(
        "evidence-collection",
        `PR ${pullRequestId} still has ${pendingChecksCount} pending/running checks. Skipping collection.`,
      );
      return; // No-op, a later job will trigger the aggregation
    }

    logger.info(
      "evidence-collection",
      `All checks complete for PR ${pullRequestId}. Aggregating evidence...`,
    );

    await transitionPipelineState(pipelineRunId, PipelineState.COLLECTING_EVIDENCE, job.id);

    // 3. For every claim in the PR, assemble its EvidenceBundle.
    // We don't persist these bundles in a new table, we just assemble them to ensure
    // the query layer succeeds, then we enqueue evaluation which will call this query layer itself.
    const allClaims = await prisma.claim.findMany({
      where: { pullRequestId },
      select: { id: true },
    });

    let hasErrors = false;
    for (const c of allClaims) {
      try {
        const bundle = await collectEvidenceForClaim(c.id);
        logger.info("evidence-collection", `Assembled bundle for claim ${c.id}: ${bundle.status}`);
      } catch (err: unknown) {
        logger.error("evidence-collection", `Failed to assemble bundle for claim ${c.id}`, {
          error: err.message,
        });
        hasErrors = true;
      }
    }

    if (hasErrors) {
      logger.warn(
        "evidence-collection",
        `Errors encountered during bundle assembly. Some claims might fail evaluation.`,
      );
    }

    await transitionPipelineState(pipelineRunId, PipelineState.EVALUATING, job.id);

    // 4. Enqueue Evaluation
    await enqueueEvaluation({
      pipelineRunId,
      pullRequestId,
    });

    logger.info("evidence-collection", `Enqueued evaluation for PR ${pullRequestId}`);
  },
  {
    connection: queueRedis,
    concurrency: 5,
  },
);

evidenceCollectionWorker.on(
  "failed",
  (job: Job<EvidenceCollectionJobData> | undefined, err: Error) => {
    if (job) {
      logger.error("evidence-collection", `Job ${job.id} failed`, { error: err.message });
    }
  },
);
