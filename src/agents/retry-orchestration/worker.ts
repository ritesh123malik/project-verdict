import { Worker, Job } from "bullmq";

import { generateFixRequest } from "../retry-agent/index";
import { collectEvidenceForClaim } from "../evidence-collector/index";

import { queueRedis } from "@/src/lib/queue/connection";
import {
  RetryOrchestrationJobData,
  enqueueCodexFixInvocation,
  enqueueScoring,
} from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";

export const QUEUE_NAME = "retry-orchestration";
const MAX_RETRY_ROUNDS = 3;

export const retryOrchestrationWorker = new Worker<RetryOrchestrationJobData>(
  QUEUE_NAME,
  async (job: Job<RetryOrchestrationJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    // Edge Case 4 Hardening: Stale SHA / Force-push check
    const currentRun = await prisma.pipelineRun.findUnique({ where: { id: pipelineRunId } });
    const latestRun = await prisma.pipelineRun.findFirst({
      where: { pullRequestId },
      orderBy: { createdAt: "desc" },
    });

    if (currentRun?.status === "failed" || (latestRun && latestRun.id !== pipelineRunId)) {
      logger.warn(
        "retry-orchestrator",
        `Pipeline run ${pipelineRunId} is stale (superseded by ${latestRun?.id}). Abandoning retry loop.`,
      );
      return;
    }

    const claims = await prisma.claim.findMany({
      where: { pullRequestId },
      include: { verdict: true, retryAttempts: true },
    });

    let fixRequested = false;

    for (const claim of claims) {
      if (!claim.verdict) continue;

      const v = claim.verdict.verdict;
      if (v === "confirmed") {
        continue; // Nothing to fix
      }

      // If Contradicted or Unverified, we need to check if we can retry
      const currentRounds = claim.retryAttempts.length;

      if (currentRounds >= MAX_RETRY_ROUNDS) {
        logger.warn(
          "retry-orchestrator",
          `Claim ${claim.id} exhausted retry cap (${MAX_RETRY_ROUNDS} rounds). Marking retry_exhausted.`,
        );
        // Update claim status directly to indicate exhaustion
        await prisma.claim.update({
          where: { id: claim.id },
          data: { status: "retry_exhausted" },
        });
        continue;
      }

      // Under cap, we generate a fix request
      logger.info(
        "retry-orchestrator",
        `Claim ${claim.id} failed verification (${v}). Initiating retry round ${currentRounds + 1}.`,
      );

      const bundle = await collectEvidenceForClaim(claim.id);
      const fixRequest = await generateFixRequest(claim.id, claim.text, claim.verdict, bundle);

      // Persist the retry attempt with concurrent execution safety (P2002 handling)
      try {
        await prisma.retryAttempt.create({
          data: {
            claimId: claim.id,
            roundNumber: currentRounds + 1,
            fixRequest: fixRequest as any,
          },
        });
      } catch (dbErr: unknown) {
        if (dbErr.code === "P2002") {
          logger.warn(
            "retry-orchestrator",
            `Blocked concurrent duplicate retry attempt for claim ${claim.id} round ${currentRounds + 1}`,
          );
          continue;
        }
        throw dbErr;
      }

      // Update claim status
      await prisma.claim.update({
        where: { id: claim.id },
        data: { status: "fix_requested" },
      });

      // Retrieve workspace path from the most recent sandbox-execution job
      // stored on the PipelineRun. Falls back to a predictable convention path.
      const workspacePath = `/tmp/verdict-workspaces/${pipelineRunId}`;

      // Enqueue to Codex
      await enqueueCodexFixInvocation({
        pipelineRunId,
        pullRequestId,
        claimId: claim.id,
        workspacePath,
      });
      fixRequested = true;
    }

    if (fixRequested) {
      logger.info(
        "retry-orchestrator",
        `Enqueued fixes for PR ${pullRequestId}. Transitioning to EXECUTING (codex).`,
      );
      // The pipeline state loops back to executing (or a new FIXING state if we had one)
      // Since codex acts on the code and will re-trigger evaluation, EXECUTING is accurate.
      await transitionPipelineState(pipelineRunId, PipelineState.EXECUTING, job.id);
    } else {
      logger.info(
        "retry-orchestrator",
        `All claims resolved or exhausted for PR ${pullRequestId}. Proceeding to SCORING.`,
      );
      // If we didn't request any fixes, it means everything is either confirmed or retry_exhausted.
      // Time to calculate the final trust score.
      await transitionPipelineState(pipelineRunId, PipelineState.SCORING, job.id);

      // Enqueue scoring — terminal stage, purely deterministic arithmetic
      await enqueueScoring({ pipelineRunId, pullRequestId });
    }
  },
  {
    connection: queueRedis,
    concurrency: 1,
  },
);

retryOrchestrationWorker.on(
  "failed",
  (job: Job<RetryOrchestrationJobData> | undefined, err: Error) => {
    if (job) {
      logger.error("retry-orchestrator", `Job ${job.id} failed`, { error: err.message });
    }
  },
);
