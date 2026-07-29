import { Queue } from "bullmq";
import { z } from "zod";

import { queueRedis } from "./connection";

// ----------------------------------------------------------------------------
// Zod Schemas for Job Payloads
// ----------------------------------------------------------------------------

export const PrIngestionJobSchema = z.object({
  pipelineRunId: z.string(),
  repositoryFullName: z.string(),
  prNumber: z.number(),
});
export type PrIngestionJobData = z.infer<typeof PrIngestionJobSchema>;

export const DiffParsingJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type DiffParsingJobData = z.infer<typeof DiffParsingJobSchema>;

export const ClaimExtractionJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type ClaimExtractionJobData = z.infer<typeof ClaimExtractionJobSchema>;

export const RepoCloneJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type RepoCloneJobData = z.infer<typeof RepoCloneJobSchema>;

export const VerificationPlanningJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
  workspacePath: z.string(),
});
export type VerificationPlanningJobData = z.infer<typeof VerificationPlanningJobSchema>;

export const SandboxExecutionJobSchema = z.object({
  pipelineRunId: z.string(),
  verificationCheckId: z.string(),
  workspacePath: z.string(),
  plan: z.object({
    memoryLimitMb: z.number(),
    commands: z.array(
      z.object({
        command: z.string(),
        timeoutMs: z.number(),
      }),
    ),
  }),
});
export type SandboxExecutionJobData = z.infer<typeof SandboxExecutionJobSchema>;

export const EvidenceCollectionJobSchema = z.object({
  pipelineRunId: z.string(),
  verificationCheckId: z.string(),
});
export type EvidenceCollectionJobData = z.infer<typeof EvidenceCollectionJobSchema>;

export const EvaluationJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type EvaluationJobData = z.infer<typeof EvaluationJobSchema>;

export const RetryOrchestrationJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type RetryOrchestrationJobData = z.infer<typeof RetryOrchestrationJobSchema>;

export const CodexFixInvocationJobSchema = z.object({
  pipelineRunId: z.string(),
  claimId: z.string(),
  pullRequestId: z.string(),
  workspacePath: z.string(),
});
export type CodexFixInvocationJobData = z.infer<typeof CodexFixInvocationJobSchema>;

export const ScoringJobSchema = z.object({
  pipelineRunId: z.string(),
  pullRequestId: z.string(),
});
export type ScoringJobData = z.infer<typeof ScoringJobSchema>;

// ----------------------------------------------------------------------------
// Queue Definitions
// ----------------------------------------------------------------------------

const defaultQueueOptions = {
  connection: queueRedis,
  defaultJobOptions: {
    removeOnComplete: true, // Keep DB small, we rely on Postgres for state
    removeOnFail: false, // Failed jobs stay in Redis for inspection (Dead Letter)
  },
};

export const queues = {
  // Ingestion often hits rate limits (GitHub API) -> needs exponential backoff
  prIngestion: new Queue<PrIngestionJobData>("pr-ingestion", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 5,
      backoff: { type: "exponential", delay: 1000 },
    },
  }),

  // Diff parsing hits GitHub API -> moderate retries
  diffParsing: new Queue<DiffParsingJobData>("diff-parsing", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
    },
  }),

  // Claim extraction hits OpenAI -> rate limits / transient errors
  claimExtraction: new Queue<ClaimExtractionJobData>("claim-extraction", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  }),

  // Repo cloning might hit network issues
  repoClone: new Queue<RepoCloneJobData>("repo-clone", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  }),

  // Verification planning hits OpenAI
  verificationPlanning: new Queue<VerificationPlanningJobData>("verification-planning", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  }),

  // Sandbox execution is mostly deterministic. If it fails due to infrastructure,
  // the worker throws SandboxUnavailableError to trigger this retry.
  sandboxExecution: new Queue<SandboxExecutionJobData>("sandbox-execution", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 2,
      backoff: { type: "fixed", delay: 5000 },
    },
  }),

  // Evidence collection parses DB rows and extracts claims
  evidenceCollection: new Queue<EvidenceCollectionJobData>("evidence-collection", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 2,
      backoff: { type: "exponential", delay: 1000 },
    },
  }),

  // Evaluation hits OpenAI
  evaluation: new Queue<EvaluationJobData>("evaluation", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  }),

  // Retry orchestration handles deciding if we need to loop back
  retryOrchestration: new Queue<RetryOrchestrationJobData>("retry-orchestration", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 2,
    },
  }),

  // Codex fix invocation hits OpenAI (or similar) heavily
  codexFixInvocation: new Queue<CodexFixInvocationJobData>("codex-fix-invocation", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 2,
      backoff: { type: "exponential", delay: 2000 },
    },
  }),

  // Scoring is terminal — pure arithmetic, no AI, fast.
  scoring: new Queue<ScoringJobData>("scoring", {
    ...defaultQueueOptions,
    defaultJobOptions: {
      ...defaultQueueOptions.defaultJobOptions,
      attempts: 2,
    },
  }),
};

// ----------------------------------------------------------------------------
// Type-safe Enqueue Helpers
// ----------------------------------------------------------------------------

export async function enqueuePrIngestion(data: PrIngestionJobData) {
  const parsed = PrIngestionJobSchema.parse(data);
  await queues.prIngestion.add("ingest", parsed);
}

export async function enqueueDiffParsing(data: DiffParsingJobData) {
  const parsed = DiffParsingJobSchema.parse(data);
  await queues.diffParsing.add("parse-diff", parsed);
}

export async function enqueueClaimExtraction(data: ClaimExtractionJobData) {
  const parsed = ClaimExtractionJobSchema.parse(data);
  await queues.claimExtraction.add("extract-claims", parsed);
}

export async function enqueueRepoClone(data: RepoCloneJobData) {
  const parsed = RepoCloneJobSchema.parse(data);
  await queues.repoClone.add("clone", parsed);
}

export async function enqueueVerificationPlanning(data: VerificationPlanningJobData) {
  const parsed = VerificationPlanningJobSchema.parse(data);
  await queues.verificationPlanning.add("plan-verification", parsed);
}

export async function enqueueSandboxExecution(data: SandboxExecutionJobData) {
  const parsed = SandboxExecutionJobSchema.parse(data);
  await queues.sandboxExecution.add("execute-sandbox", parsed);
}

export async function enqueueEvidenceCollection(data: EvidenceCollectionJobData) {
  const parsed = EvidenceCollectionJobSchema.parse(data);
  await queues.evidenceCollection.add("collect-evidence", parsed);
}

export async function enqueueEvaluation(data: EvaluationJobData) {
  const parsed = EvaluationJobSchema.parse(data);
  await queues.evaluation.add("evaluate", parsed);
}

export async function enqueueRetryOrchestration(data: RetryOrchestrationJobData) {
  const parsed = RetryOrchestrationJobSchema.parse(data);
  await queues.retryOrchestration.add("orchestrate-retry", parsed);
}

export async function enqueueCodexFixInvocation(data: CodexFixInvocationJobData) {
  const parsed = CodexFixInvocationJobSchema.parse(data);
  await queues.codexFixInvocation.add("invoke-codex", parsed);
}

export async function enqueueScoring(data: ScoringJobData) {
  const parsed = ScoringJobSchema.parse(data);
  await queues.scoring.add("compute-score", parsed);
}
