import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { VerificationPlanningJobData, enqueueSandboxExecution } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { planVerificationForClaim } from "./index";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";

export const QUEUE_NAME = "verification-planning";

export const verificationPlanningWorker = new Worker<VerificationPlanningJobData>(
  QUEUE_NAME,
  async (job: Job<VerificationPlanningJobData>) => {
    const { pipelineRunId, pullRequestId, workspacePath } = job.data;

    logger.info("verification-planning", `Starting planning for PR ${pullRequestId}`, {
      pipelineRunId,
    });

    const claims = await prisma.claim.findMany({
      where: { pullRequestId },
    });

    for (const claim of claims) {
      try {
        const planOutput = await planVerificationForClaim(pipelineRunId, claim.id, workspacePath);

        // Persist the plan and its checks
        const plan = await prisma.verificationPlan.create({
          data: {
            claimId: claim.id,
            status: "planned",
            checks: {
              create: planOutput.checks.map((check) => ({
                type: check.type,
                target: check.target,
                rationale: check.rationale,
                status: "pending",
              })),
            },
          },
          include: { checks: true },
        });

        // For each check, enqueue a sandbox execution job
        // (Prompt 30 notes: could run sequential or parallel. Here we enqueue them individually,
        // BullMQ concurrency will govern parallelism. But wait, we need to pass commands to SandboxExecution Job.
        // We will construct the commands here.)
        for (const check of plan.checks) {
          let command = "";

          if (check.type === "test") {
            // Placeholder: The Sandbox Executor will dynamically detect the runner
            command = `DETECT_TEST_RUNNER ${check.target}`;
          } else if (check.type === "coverage") {
            command = `DETECT_COVERAGE_RUNNER ${check.target}`;
          } else if (check.type === "static-analysis") {
            command = `DETECT_STATIC_ANALYSIS_RUNNER ${check.target}`;
          } else if (check.type === "file-existence") {
            command = `test -f ${check.target}`;
          } else {
            command = `echo "Unsupported check type: ${check.type}" && exit 1`;
          }

          await enqueueSandboxExecution({
            pipelineRunId,
            verificationCheckId: check.id,
            workspacePath,
            plan: {
              memoryLimitMb: 512,
              commands: [
                {
                  command,
                  timeoutMs: 30000, // 30s per check
                },
              ],
            },
          });
        }
      } catch (error: unknown) {
        logger.error("verification-planning", `Failed to plan claim ${claim.id}`, {
          error: error.message,
        });
        // Update claim status if planning completely fails
        await prisma.claim.update({
          where: { id: claim.id },
          data: { status: "planning_failed" },
        });
      }
    }

    await transitionPipelineState(pipelineRunId, PipelineState.CLONING, job.id);

    logger.info("verification-planning", `Planning complete for PR ${pullRequestId}`);
  },
  {
    connection: queueRedis,
    concurrency: 2, // LLM interactions are network bound
  },
);

verificationPlanningWorker.on(
  "failed",
  (job: Job<VerificationPlanningJobData> | undefined, err: Error) => {
    if (job) {
      logger.error("verification-planning", `Job ${job.id} failed`, { error: err.message });
    }
  },
);
