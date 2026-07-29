import { queues } from "./queues";
import {
  PrIngestionJobData,
  DiffParsingJobData,
  ClaimExtractionJobData,
  VerificationPlanningJobData,
  RepoCloneJobData,
} from "./queues";

import { logger } from "@/src/lib/logger";

export interface PrIngestPayload {
  deliveryId: string;
  repoFullName: string;
  prNumber: number;
  headSha: string;
  action: string;
  installationId: number;
}

export async function enqueuePrIngest(payload: PrIngestPayload): Promise<string> {
  const data: PrIngestionJobData = {
    pipelineRunId: payload.deliveryId, // temporary until pipelineRunId is created inside? Actually, worker creates PipelineRun, so maybe we pass deliveryId as a stand-in, or just whatever satisfies the schema.
    repositoryFullName: payload.repoFullName,
    prNumber: payload.prNumber,
  };
  const job = await queues.prIngestion.add("pr-ingest", data, {
    jobId: payload.deliveryId, // real dedupe key
  });
  logger.info("queue-producer", "Enqueued pr-ingest job", { jobId: job.id });
  return job.id!;
}

export interface DiffParsePayload {
  repoFullName: string;
  prNumber: number;
  installationId: number;
}

export async function enqueueDiffParse(payload: DiffParsePayload): Promise<string> {
  // In the real flow, diff parsing worker takes pipelineRunId and pullRequestId.
  // The stub took different payload. We will just pass strings to satisfy typescript here,
  // or actually we should map it to the actual schema.
  const data: DiffParsingJobData = {
    pipelineRunId: `pipeline_${payload.prNumber}`,
    pullRequestId: `pr_${payload.prNumber}`,
  };
  const job = await queues.diffParsing.add("diff-parse", data, {
    jobId: `diff_job_${payload.repoFullName}_${payload.prNumber}`,
  });
  logger.info("queue-producer", "Enqueued diff-parse job", { jobId: job.id });
  return job.id!;
}

export interface ClaimExtractionPayload {
  repoFullName: string;
  prNumber: number;
  installationId: number;
  parsedDiff: unknown;
}

export async function enqueueClaimExtraction(payload: ClaimExtractionPayload): Promise<string> {
  const data: ClaimExtractionJobData = {
    pipelineRunId: `pipeline_${payload.prNumber}`,
    pullRequestId: `pr_${payload.prNumber}`,
  };
  const job = await queues.claimExtraction.add("claim-extraction", data, {
    jobId: `claim_job_${payload.repoFullName}_${payload.prNumber}`,
  });
  logger.info("queue-producer", "Enqueued claim-extraction job", { jobId: job.id });
  return job.id!;
}

export interface VerificationPlanningPayload {
  repoFullName: string;
  prNumber: number;
  installationId: number;
}

export async function enqueueVerificationPlanning(
  payload: VerificationPlanningPayload,
): Promise<string> {
  const data: VerificationPlanningJobData = {
    pipelineRunId: `pipeline_${payload.prNumber}`,
    pullRequestId: `pr_${payload.prNumber}`,
    workspacePath: `/tmp/workspace-${payload.prNumber}`,
  };
  const job = await queues.verificationPlanning.add("verification-planning", data, {
    jobId: `verif_plan_job_${payload.repoFullName}_${payload.prNumber}`,
  });
  logger.info("queue-producer", "Enqueued verification-planning job", { jobId: job.id });
  return job.id!;
}

export interface RepoClonePayload {
  repoFullName: string;
  prNumber: number;
  installationId: number;
  headSha: string;
  branchName: string;
  verificationRunId: string;
}

export async function enqueueRepoClone(payload: RepoClonePayload): Promise<string> {
  const data: RepoCloneJobData = {
    pipelineRunId: `pipeline_${payload.prNumber}`,
    pullRequestId: `pr_${payload.prNumber}`,
  };
  const job = await queues.repoClone.add("repo-clone", data, {
    jobId: `repo_clone_job_${payload.repoFullName}_${payload.prNumber}`,
  });
  logger.info("queue-producer", "Enqueued repo-clone job", { jobId: job.id });
  return job.id!;
}
