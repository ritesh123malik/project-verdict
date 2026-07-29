import { getAppClient } from "@/src/lib/github/app-client";
import { fetchAndParsePullRequest } from "@/src/lib/github/pr-parser";
import { PrIngestPayload } from "@/src/lib/queue/producer";
import { enqueueDiffParsing } from "@/src/lib/queue/queues";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";
import { createPipelineRun } from "@/src/lib/pipeline/pipeline-run";
import { transitionPipelineState, PipelineState } from "@/src/lib/pipeline/state-machine";

/**
 * Core logic for the pr-ingest job.
 * This function will be wrapped by BullMQ (configured in Prompt 29).
 *
 * Flow:
 * 1. Creates an authenticated GitHub App client for the specific installation.
 * 2. Fetches full PR details via pr-parser to get a normalized ParsedPullRequest.
 * 3. Upserts the PullRequest in the database.
 * 4. (Future) Enqueues diff-parse job.
 */
export async function processPrIngestJob(payload: PrIngestPayload): Promise<void> {
  const { repoFullName, prNumber, installationId } = payload;

  // Do NOT log body or commit messages, but do log identifying details
  logger.info("pr-ingest-worker", "Starting PR ingestion", {
    repoFullName,
    prNumber,
    installationId,
  });

  // 1. Authenticate via GitHub App Installation
  const octokit = getAppClient(installationId);
  const parts = repoFullName.split("/");
  const repoOwner = parts[0] as string;
  const repoName = parts[1] as string;

  if (!repoOwner || !repoName) {
    throw new Error(`Invalid repoFullName: ${repoFullName}`);
  }

  // 2. Fetch and parse PR details securely (traps rate limits / 403s)
  const parsedPr = await fetchAndParsePullRequest(octokit, repoOwner, repoName, prNumber);

  // 3. Upsert the PullRequest row in the database
  // We need to resolve the repository ID first.
  let repository = await prisma.repository.findUnique({
    where: { fullName: repoFullName },
  });

  // If the repository doesn't exist in our DB yet, we create it just-in-time
  // Note: For a real app, a repo installation webhook would populate this,
  // but for hackathon velocity we can lazy-create it.
  if (!repository) {
    logger.info("pr-ingest-worker", "Lazy-creating repository record", { repoFullName });

    // We fetch repo details via API to get the correct githubId
    const { data: repoData } = await octokit.rest.repos.get({
      owner: repoOwner,
      repo: repoName,
    });

    // Determine user relation based on who installed the app (we need a placeholder or look up)
    // For this hackathon, we assume the repo belongs to a system user or we look up by githubId.
    // Given Volume 1 schema requires userId, if we don't have a user, this would fail.
    // Since we're Upserting a PR, let's assume the Repo exists from the dashboard flow.
    // If it doesn't, we throw to let the worker fail cleanly.
    throw new Error(
      `Repository ${repoFullName} not found in database. Dashboard sync required first.`,
    );
  }

  await prisma.pullRequest.upsert({
    where: {
      repositoryId_number: {
        repositoryId: repository.id,
        number: parsedPr.number,
      },
    },
    update: {
      title: parsedPr.title,
      body: parsedPr.body ?? null,
      headSha: parsedPr.headSha,
      baseSha: parsedPr.baseSha,
      commitCount: parsedPr.commitMessages.length,
      filesChangedCount: parsedPr.filesChanged.length,
      status: "synced",
    },
    create: {
      repositoryId: repository.id,
      number: parsedPr.number,
      title: parsedPr.title,
      body: parsedPr.body ?? null,
      authorLogin: parsedPr.authorLogin,
      headSha: parsedPr.headSha,
      baseSha: parsedPr.baseSha,
      commitCount: parsedPr.commitMessages.length,
      filesChangedCount: parsedPr.filesChanged.length,
      status: "synced",
    },
  });

  logger.info("pr-ingest-worker", "Successfully ingested PR", {
    repoFullName,
    prNumber,
    headSha: parsedPr.headSha,
  });

  // 3b. Create PipelineRun
  // Here we use the actual DB id of the pull request
  const prRow = await prisma.pullRequest.findUniqueOrThrow({
    where: {
      repositoryId_number: { repositoryId: repository.id, number: parsedPr.number },
    },
  });

  const pipelineRun = await createPipelineRun(prRow.id);
  await transitionPipelineState(pipelineRun.id, PipelineState.PARSING);

  // 4. Enqueue diff-parse job
  // Now we can pass the real pipelineRunId downstream
  await enqueueDiffParsing({
    pipelineRunId: pipelineRun.id,
    pullRequestId: prRow.id,
  });
}
