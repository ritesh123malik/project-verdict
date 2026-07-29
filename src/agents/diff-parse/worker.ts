import { Worker, Job } from "bullmq";

import { getAppClient } from "@/src/lib/github/app-client";
import { fetchAndParseDiff } from "@/src/lib/github/diff-parser";
import { queueRedis } from "@/src/lib/queue/connection";
import { DiffParsingJobData, enqueueClaimExtraction } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";
import { DiffTooLargeError } from "@/src/lib/errors";

const MAX_DB_FILES_CAP = 300;

export const QUEUE_NAME = "diff-parsing";

export const diffParsingWorker = new Worker<DiffParsingJobData>(
  QUEUE_NAME,
  async (job: Job<DiffParsingJobData>) => {
    const { pipelineRunId, pullRequestId } = job.data;

    logger.info("diff-parse-worker", "Starting diff parsing", {
      pullRequestId,
      pipelineRunId,
    });

    const pullRequest = await prisma.pullRequest.findUniqueOrThrow({
      where: { id: pullRequestId },
      include: { repository: true },
    });

    const prNumber = pullRequest.number;
    const repoFullName = pullRequest.repository.fullName;
    const installationId = 0; // Mocked for hackathon velocity, or fetch from DB / app token

    const parts = repoFullName.split("/");
    const repoOwner = parts[0] as string;
    const repoName = parts[1] as string;
    if (!repoOwner || !repoName) throw new Error(`Invalid repoFullName: ${repoFullName}`);

    const octokit = getAppClient(installationId);

    // 1. Fetch and parse diff
    const parsedDiff = await fetchAndParseDiff(octokit, repoOwner, repoName, prNumber);

    // 2. We already resolved PullRequest in DB above

    // 3. Enforce max file cap for DB persistence
    if (parsedDiff.length > MAX_DB_FILES_CAP) {
      logger.warn(
        "diff-parse-worker",
        `Diff exceeds file cap (${parsedDiff.length} > ${MAX_DB_FILES_CAP}). Truncating DB summary.`,
        { prNumber },
      );
      // If the diff is absurdly large (e.g. 1000 files), it might still be under the 3MB text size limit,
      // but we don't want to insert 1000 rows into FileChange.
      // However, the downstream Claim Extractor might still need the full diff.
      // Wait, if it exceeds the DB cap, do we fail the whole PR?
      // "Persist full structure up to N files, summarize beyond that"
    }

    const filesToPersist = parsedDiff.slice(0, MAX_DB_FILES_CAP);

    // 4. Persist FileChange records in a transaction
    // First, clear any existing FileChange records for this PR (since it's an upsert/sync)
    await prisma.$transaction(async (tx) => {
      await tx.fileChange.deleteMany({
        where: { pullRequestId: pullRequest.id },
      });

      // Insert new ones
      if (filesToPersist.length > 0) {
        await tx.fileChange.createMany({
          data: filesToPersist.map((f) => ({
            pullRequestId: pullRequest.id,
            path: f.path,
            status: f.status,
            additions: f.additions,
            deletions: f.deletions,
          })),
        });
      }
    });

    logger.info("diff-parse-worker", "Successfully parsed and persisted diff summary", {
      repoFullName,
      prNumber,
      totalFiles: parsedDiff.length,
      persistedFiles: filesToPersist.length,
    });

    // Update state machine
    await transitionPipelineState(pipelineRunId, PipelineState.CLAIMS_EXTRACTED, job.id);

    // 5. Enqueue Claim Extraction
    await enqueueClaimExtraction({
      pipelineRunId,
      pullRequestId,
    });
  },
  {
    connection: queueRedis,
    concurrency: 2,
  },
);

diffParsingWorker.on("failed", (job: Job<DiffParsingJobData> | undefined, err: Error) => {
  if (job) {
    logger.error("diff-parse-worker", `Job ${job.id} failed`, { error: err.message });
  }
});
