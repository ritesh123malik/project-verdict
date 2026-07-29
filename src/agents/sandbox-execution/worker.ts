import { Worker, Job } from "bullmq";

import { queueRedis } from "@/src/lib/queue/connection";
import { SandboxExecutionJobData, enqueueEvidenceCollection } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { executePlan } from "@/src/lib/sandbox/executor";
import { SandboxUnavailableError } from "@/src/lib/errors";
import { detectTestRunner, buildTestCommand } from "@/src/lib/sandbox/test-runner-detector";
import { parseTestResult } from "@/src/lib/sandbox/test-result-parser";
import { TestRunner } from "@/src/types/test-result";
import { parseCoverageResult } from "@/src/lib/sandbox/coverage-collector";
import {
  detectStaticAnalysisRunner,
  buildStaticAnalysisCommand,
  parseStaticAnalysisResult,
} from "@/src/lib/sandbox/static-analysis-runner";
import { StaticAnalysisRunner } from "@/src/types/static-analysis";

export const QUEUE_NAME = "sandbox-execution";

export const sandboxExecutionWorker = new Worker<SandboxExecutionJobData>(
  QUEUE_NAME,
  async (job: Job<SandboxExecutionJobData>) => {
    // Note: the payload has `verificationCheckId`, not `verificationRunId`. We will create a `VerificationRun` here.
    const { pipelineRunId, verificationCheckId, workspacePath, plan } = job.data;

    logger.info("sandbox-execution", `Starting execution for check ${verificationCheckId}`, {
      workspacePath,
    });

    // Create a new VerificationRun for this attempt
    const run = await prisma.verificationRun.create({
      data: {
        verificationCheckId,
        status: "running",
      },
    });

    const check = await prisma.verificationCheck.findUniqueOrThrow({
      where: { id: verificationCheckId },
    });

    let runner: TestRunner = null;
    let staticRunner: StaticAnalysisRunner = null;

    if (check.type === "test" || check.type === "coverage") {
      runner = detectTestRunner(workspacePath);
      if (!runner) {
        logger.info("sandbox-execution", `No test runner found for check ${verificationCheckId}`, {
          workspacePath,
        });
        await prisma.verificationRun.update({
          where: { id: run.id },
          data: { status: "no_test_runner_found" },
        });

        await enqueueEvidenceCollection({ pipelineRunId, verificationCheckId });
        return;
      }

      // Rebuild the command array dynamically
      const testCommand = buildTestCommand(
        runner,
        check.target === "all" ? undefined : check.target,
        check.type === "coverage",
      );
      plan.commands = [{ command: testCommand, timeoutMs: plan.commands[0]?.timeoutMs || 30000 }];
    } else if (check.type === "static-analysis") {
      staticRunner = detectStaticAnalysisRunner(workspacePath);
      if (!staticRunner) {
        logger.info(
          "sandbox-execution",
          `No static analysis runner found for check ${verificationCheckId}`,
          { workspacePath },
        );
        await prisma.verificationRun.update({
          where: { id: run.id },
          data: { status: "no_static_analysis_config" },
        });

        await enqueueEvidenceCollection({ pipelineRunId, verificationCheckId });
        return;
      }

      const lintCommand = buildStaticAnalysisCommand(
        staticRunner,
        check.target === "all" ? undefined : check.target,
      );
      plan.commands = [{ command: lintCommand, timeoutMs: plan.commands[0]?.timeoutMs || 30000 }];
    }

    try {
      const result = await executePlan(workspacePath, plan);

      await prisma.verificationRun.update({
        where: { id: run.id },
        data: {
          status: result.status === "success" ? "executed_success" : `executed_${result.status}`,
          exitCode: result.exitCode,
          stdoutSummary: result.stdoutSummary,
          durationMs: result.durationMs,
        },
      });

      if (check.type === "test" && runner) {
        const testResult = parseTestResult(workspacePath, runner);
        if (testResult) {
          await prisma.verificationCheck.update({
            where: { id: check.id },
            data: {
              passedCount: testResult.passedCount,
              failedCount: testResult.failedCount,
              failingTestNames: testResult.failingTestNames,
            },
          });
        }
      } else if (check.type === "coverage" && runner) {
        const coverageResult = parseCoverageResult(workspacePath, runner);
        if (coverageResult) {
          await prisma.verificationCheck.update({
            where: { id: check.id },
            data: {
              coverageFiles: coverageResult.filesCovered,
              coveragePercentages: coverageResult.percentageByFile,
            },
          });
        }
      } else if (check.type === "static-analysis" && staticRunner) {
        const lintResult = parseStaticAnalysisResult(workspacePath, staticRunner);
        if (lintResult) {
          await prisma.verificationCheck.update({
            where: { id: check.id },
            data: {
              lintErrorCount: lintResult.errorCount,
              lintWarningCount: lintResult.warningCount,
              lintIssues: lintResult.issues as any,
            },
          });
        }
      }

      // Enqueue evidence-collection job
      await enqueueEvidenceCollection({
        pipelineRunId,
        verificationCheckId,
      });
      logger.info("sandbox-execution", `Execution complete for run ${run.id}`, {
        resultStatus: result.status,
      });
    } catch (error: unknown) {
      if (error instanceof SandboxUnavailableError) {
        logger.warn(
          "sandbox-execution",
          `Sandbox unavailable for check ${verificationCheckId}, will retry`,
          { error: error.message },
        );
        throw error; // Throwing triggers BullMQ retry with backoff for infra failures
      }

      logger.error(
        "sandbox-execution",
        `Terminal error during execution for check ${verificationCheckId}`,
        { error: error.message, stack: error.stack },
      );

      await prisma.verificationRun.update({
        where: { id: run.id },
        data: {
          status: "execution_failed",
          stdoutSummary: `Internal Execution Error: ${error.message}`,
        },
      });
    }
  },
  {
    connection: queueRedis,
    concurrency: 5,
  },
);

sandboxExecutionWorker.on("failed", (job: Job<SandboxExecutionJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("sandbox-execution", `Job ${job.id} failed`, { error: err.message });
  }
});
