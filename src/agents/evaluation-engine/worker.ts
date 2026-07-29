import { Worker, Job } from "bullmq";

import { collectEvidenceForClaim } from "../evidence-collector/index";

import { queueRedis } from "@/src/lib/queue/connection";
import { EvaluationJobData, enqueueRetryOrchestration } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";
import { evaluateClaimWithRetry } from "./index";

export const QUEUE_NAME = "evaluation";

export const evaluationWorker = new Worker<EvaluationJobData>(
  QUEUE_NAME,
  async (job: Job<EvaluationJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    logger.info("evaluation-worker", `Starting evaluation for PR ${pullRequestId}`);

    const claims = await prisma.claim.findMany({
      where: { pullRequestId },
    });

    let hasContradictions = false;

    for (const claim of claims) {
      logger.info("evaluation-worker", `Evaluating claim ${claim.id}`);

      try {
        const bundle = await collectEvidenceForClaim(claim.id);
        const verdict = await evaluateClaimWithRetry(claim.id, claim.text, bundle);

        if (verdict.verdict === "contradicted") {
          hasContradictions = true;
        }

        // Persist the verdict
        await prisma.verdict.upsert({
          where: { claimId: claim.id },
          update: {
            verdict: verdict.verdict,
            confidence: verdict.confidence,
            explanation: verdict.explanation,
            evidenceReferences: verdict.evidenceReferences,
          },
          create: {
            claimId: claim.id,
            verdict: verdict.verdict,
            confidence: verdict.confidence,
            explanation: verdict.explanation,
            evidenceReferences: verdict.evidenceReferences,
          },
        });

        // Update the claim status
        await prisma.claim.update({
          where: { id: claim.id },
          data: { status: "evaluated" },
        });
      } catch (error: unknown) {
        logger.error("evaluation-worker", `Failed to evaluate claim ${claim.id}`, {
          error: error.message,
        });
        // Could mark claim as evaluation_failed but we let the queue handle retries for transient issues
        throw error;
      }
    }

    if (hasContradictions) {
      logger.info(
        "evaluation-worker",
        `Contradictions found for PR ${pullRequestId}. Enqueueing retry orchestration.`,
      );
      await transitionPipelineState(pipelineRunId, PipelineState.RETRYING, job.id);

      await enqueueRetryOrchestration({
        pipelineRunId,
        pullRequestId,
      });
    } else {
      logger.info(
        "evaluation-worker",
        `All claims evaluated without contradiction for PR ${pullRequestId}. Enqueueing scoring (via retry-orchestration stub).`,
      );

      // Note: Prompt 35 specifies "otherwise proceed toward scoring".
      // Since Prompt 36 (Retry/Scoring orchestrator) handles the final scoring,
      // we transition to SCORING and enqueue it. Wait, the prompt says "enqueue retry-orchestration".
      // The `retryOrchestration` queue actually handles both Retry and Trust Scoring in Prompt 36.
      // So we will transition state to SCORING and enqueue the same queue?
      // Let's transition to SCORING and let the next agent run.
      await transitionPipelineState(pipelineRunId, PipelineState.SCORING, job.id);

      await enqueueRetryOrchestration({
        pipelineRunId,
        pullRequestId,
      });
    }
  },
  {
    connection: queueRedis,
    concurrency: 2, // LLM interactions are network bound
  },
);

evaluationWorker.on("failed", (job: Job<EvaluationJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("evaluation-worker", `Job ${job.id} failed`, { error: err.message });
  }
});
