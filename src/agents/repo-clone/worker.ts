import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { RepoCloneJobData } from "@/src/lib/queue/queues";
import { shallowClone } from "@/src/lib/sandbox/repo-clone";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";

export const QUEUE_NAME = "repo-clone";

export const repoCloneWorker = new Worker<RepoCloneJobData>(
  QUEUE_NAME,
  async (job: Job<RepoCloneJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    logger.info("repo-clone-worker", `Starting repository clone for PR ${pullRequestId}`);

    const pr = await prisma.pullRequest.findUniqueOrThrow({
      where: { id: pullRequestId },
      include: { repository: true },
    });

    const branchName = pr.headSha ? `refs/pull/${pr.number}/head` : "main";

    try {
      // 2. Perform the clone
      // Note: If successful, we deliberately DO NOT clean up the directory here in a finally block.
      // Cleanup of a successful clone is the responsibility of the downstream sandbox-execution job
      // to allow it to execute the code. If an error is thrown, shallowClone cleans up internally.
      const workspacePath = await shallowClone({
        repoFullName: pr.repository.fullName,
        branchName,
        headSha: pr.headSha || "",
        jobId: job.id!,
        installationId: 0, // Mocked for hackathon velocity, or fetch from DB
      });

      logger.info("repo-clone-worker", "Repository clone successful", {
        jobId: job.id,
        workspacePath,
      });

      await transitionPipelineState(pipelineRunId, PipelineState.EXECUTING, job.id);

      // In a real system we would enqueue SandboxExecution here if it wasn't done by Verification Planner.
      // Given the current architecture, Verification Planner enqueued them.
      // The sandbox jobs might wait for `workspacePath` to exist, or we can enqueue them here instead.
      // For now, just mark the pipeline transition.
    } catch (error: unknown) {
      logger.error("repo-clone-worker", "Repository clone failed", {
        jobId: job.id,
        error: error.message,
      });
      throw error;
    }
  },
  {
    connection: queueRedis,
    concurrency: 2,
  },
);

repoCloneWorker.on("failed", (job: Job<RepoCloneJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("repo-clone-worker", `Job ${job.id} failed`, { error: err.message });
  }
});
