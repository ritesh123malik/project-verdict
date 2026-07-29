import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import {
  CodexFixInvocationJobData,
  enqueueSandboxExecution,
  SandboxExecutionJobData,
} from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { invokeCodexFix } from "@/src/lib/codex/invoke";
import { applyDiff } from "@/src/lib/codex/apply-diff";
import type { FixRequest } from "@/src/agents/retry-agent/schema";

export const QUEUE_NAME = "codex-fix-invocation";

export const codexFixWorker = new Worker<CodexFixInvocationJobData>(
  QUEUE_NAME,
  async (job: Job<CodexFixInvocationJobData>) => {
    const { pipelineRunId, claimId, pullRequestId, workspacePath } = job.data;

    logger.info("codex-fix-worker", `Starting Codex fix for claim ${claimId}`, {
      pipelineRunId,
      workspacePath,
    });

    // -------------------------------------------------------------------
    // 1. Load the most recent RetryAttempt for this claim to get the FixRequest
    // -------------------------------------------------------------------
    const retryAttempt = await prisma.retryAttempt.findFirst({
      where: { claimId },
      orderBy: { roundNumber: "desc" },
    });

    if (!retryAttempt) {
      logger.error("codex-fix-worker", `No RetryAttempt found for claim ${claimId}`);
      throw new Error(`No RetryAttempt found for claim ${claimId}`);
    }

    const fixRequest = retryAttempt.fixRequest as FixRequest;

    // -------------------------------------------------------------------
    // 2. Invoke the Codex agent loop — produces a unified diff + trace
    // -------------------------------------------------------------------
    let invokeResult: Awaited<ReturnType<typeof invokeCodexFix>>;
    let diffApplyError: string | undefined;

    try {
      invokeResult = await invokeCodexFix(fixRequest, workspacePath);
    } catch (invokeErr: unknown) {
      // Codex invocation failed outright — persist as a failed attempt,
      // which counts against the retry cap (Prompt 36) naturally.
      logger.error("codex-fix-worker", `Codex invocation failed for claim ${claimId}`, {
        error: invokeErr.message,
      });

      await prisma.codexFixAttempt.create({
        data: {
          retryAttemptId: retryAttempt.id,
          diffProduced: "(invocation failed — no diff produced)",
          filesModified: [],
          reasoningTrace: invokeErr.message,
          applied: false,
          applyError: invokeErr.message,
        },
      });

      // Re-throw so BullMQ marks the job as failed (retry cap handled by Prompt 36)
      throw invokeErr;
    }

    // -------------------------------------------------------------------
    // 3. Apply the diff to the workspace
    // -------------------------------------------------------------------
    let applied = false;

    if (invokeResult.filesModified.length === 0) {
      diffApplyError = "Codex produced no file changes";
      logger.warn("codex-fix-worker", diffApplyError, { claimId });
    } else {
      const applyResult = await applyDiff(workspacePath, invokeResult.diffProduced);
      applied = applyResult.applied;
      if (!applyResult.applied) {
        diffApplyError = applyResult.applyError;
        logger.warn("codex-fix-worker", "Diff did not apply cleanly", {
          claimId,
          error: diffApplyError,
        });
      }
    }

    // -------------------------------------------------------------------
    // 4. Persist CodexFixAttempt — ALWAYS, even on failure.
    //    This is the primary audit + demo evidence.
    // -------------------------------------------------------------------
    await prisma.codexFixAttempt.create({
      data: {
        retryAttemptId: retryAttempt.id,
        diffProduced: invokeResult.diffProduced,
        filesModified: invokeResult.filesModified,
        reasoningTrace: invokeResult.reasoningTrace,
        applied,
        applyError: diffApplyError ?? null,
      },
    });

    logger.info("codex-fix-worker", `CodexFixAttempt persisted`, {
      claimId,
      applied,
      filesModified: invokeResult.filesModified,
    });

    // -------------------------------------------------------------------
    // 5. If fix was applied: re-enqueue sandbox-execution for re-verification.
    //    If not: throw so BullMQ counts this as a failed job round.
    // -------------------------------------------------------------------
    if (!applied) {
      throw new Error(`Codex fix not applied for claim ${claimId}: ${diffApplyError ?? "unknown"}`);
    }

    // Load the verification plans to rebuild the execution job
    const verificationPlans = await prisma.verificationPlan.findMany({
      where: { claimId },
      include: { checks: true },
    });

    for (const plan of verificationPlans) {
      for (const check of plan.checks) {
        const executionPlan: SandboxExecutionJobData["plan"] = {
          memoryLimitMb: 512,
          commands: [{ command: "npm test", timeoutMs: 60_000 }],
        };

        await enqueueSandboxExecution({
          pipelineRunId,
          verificationCheckId: check.id,
          workspacePath,
          plan: executionPlan,
        });

        logger.info("codex-fix-worker", `Re-enqueued sandbox-execution for check ${check.id}`);
      }
    }

    logger.info(
      "codex-fix-worker",
      `Codex fix complete for claim ${claimId}. Re-verification enqueued.`,
    );
  },
  {
    connection: queueRedis,
    concurrency: 1, // Codex fix is expensive — serialize per worker instance
  },
);

codexFixWorker.on("failed", (job: Job<CodexFixInvocationJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("codex-fix-worker", `Job ${job.id} failed (counts against retry cap)`, {
      error: err.message,
      claimId: job.data.claimId,
    });
  }
});
