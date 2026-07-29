import "dotenv/config";
import { Job } from "bullmq";

import { generateFixRequest } from "../src/agents/retry-agent/index";
import { logger } from "../src/lib/logger";
import { EvidenceBundle } from "../src/types/evidence-bundle";
import { __setOpenAIClientForTesting } from "../src/lib/openai/client";
import { __setTrackAgentCallForTesting } from "../src/lib/openai/telemetry";
import { retryOrchestrationWorker } from "../src/agents/retry-orchestration/worker";
import { prisma } from "../src/lib/db/client";
import { PipelineState } from "../src/lib/pipeline/state-machine";
import { queues } from "../src/lib/queue/queues";

__setTrackAgentCallForTesting(async () => {});

class MockOpenAI {
  public chat = {
    completions: {
      create: async (params: any) => {
        return {
          usage: { prompt_tokens: 10, completion_tokens: 10 },
          choices: [
            {
              message: {
                content: JSON.stringify({
                  claimId: "test-claim",
                  failureDescription: "The test npm test failed because index is not exported.",
                  suggestedScope: "Check src/index.ts and ensure the function is exported.",
                }),
              },
            },
          ],
        };
      },
    },
  };
}

async function runTests() {
  const mockBundle: EvidenceBundle = {
    claimId: "test-claim",
    status: "has_evidence",
    filesImplicated: ["src/index.ts"],
    diffEvidence: [{ path: "src/index.ts", status: "modified", additions: 10, deletions: 5 }],
    testEvidence: [
      { target: "npm test", passedCount: 4, failedCount: 1, failingTestNames: ["index test"] },
    ],
    coverageEvidence: [],
    staticAnalysisEvidence: [],
  };

  const mockClient = new MockOpenAI();
  __setOpenAIClientForTesting(mockClient);

  try {
    logger.info("test", "Testing FixRequest generation");
    const fixRequest = await generateFixRequest(
      "test-claim",
      "Adds index",
      { verdict: "contradicted", explanation: "Test failed.", evidenceReferences: ["index test"] },
      mockBundle,
    );

    if (fixRequest.claimId !== "test-claim") throw new Error("Claim ID mismatch");
    if (!fixRequest.failureDescription.includes("failed"))
      throw new Error("Missing failure description");
    if (!fixRequest.suggestedScope.includes("src/index.ts"))
      throw new Error("Missing suggested scope");

    logger.info("test", "Testing retry orchestration cap enforcement");

    // Mock Prisma for the test
    let claimStatus = "evaluated";
    let pipelineStatus: string = PipelineState.RETRYING;

    const originalFindMany = prisma.claim.findMany;
    const originalUpdate = prisma.claim.update;
    const originalPipelineUpdate = prisma.pipelineRun.update;
    const originalRetryCreate = prisma.retryAttempt.create;
    const originalFindUniqueClaim = prisma.claim.findUnique;
    const originalFindUniquePipeline = prisma.pipelineRun.findUnique;
    const originalTransaction = prisma.$transaction;

    // @ts-ignore
    prisma.$transaction = async (fn: any) => {
      // Just run the function with prisma as the tx object
      return fn(prisma);
    };

    // @ts-ignore
    prisma.claim.findMany = async () => [
      {
        id: "test-claim",
        pullRequestId: "test-pr",
        text: "Failing claim",
        verdict: { verdict: "contradicted" },
        retryAttempts: [{}, {}, {}], // 3 existing attempts to exhaust the cap
      },
    ];

    // @ts-ignore
    prisma.claim.update = async ({ data }: any) => {
      if (data.status) claimStatus = data.status;
    };

    // @ts-ignore
    prisma.pipelineRun.update = async ({ data }: any) => {
      if (data.status) pipelineStatus = data.status;
    };

    // @ts-ignore
    prisma.pipelineRun.findUnique = async () => ({
      id: "test-pipeline-run",
      status: pipelineStatus,
    });

    // @ts-ignore
    prisma.claim.findUnique = async () => ({ id: "test-claim", status: claimStatus });

    // @ts-ignore
    prisma.pipelineStateTransition.create = async () => ({});

    // Run the worker processor directly with a mocked job
    const mockJob = {
      id: "test-job",
      data: { pipelineRunId: "test-pipeline-run", pullRequestId: "test-pr" },
    } as Job<any>;

    // We expect it to mark as retry_exhausted and transition to SCORING, not enqueue Codex
    const codexQueueAddSpy: any[] = [];
    const originalAdd = queues.codexFixInvocation.add;
    queues.codexFixInvocation.add = async (name: string, data: any) => {
      codexQueueAddSpy.push(data);
      return {} as any;
    };

    try {
      // @ts-ignore - reaching into the protected process method for testing
      await retryOrchestrationWorker.processFn(mockJob);

      if (claimStatus !== "retry_exhausted")
        throw new Error("Expected claim to be marked retry_exhausted");

      if (pipelineStatus !== PipelineState.SCORING)
        throw new Error("Expected pipeline to transition to SCORING");

      if (codexQueueAddSpy.length > 0)
        throw new Error("Expected no Codex invocations due to exhausted cap");
    } finally {
      queues.codexFixInvocation.add = originalAdd;
      prisma.claim.findMany = originalFindMany;
      prisma.claim.update = originalUpdate;
      prisma.pipelineRun.update = originalPipelineUpdate;
      prisma.retryAttempt.create = originalRetryCreate;
      prisma.claim.findUnique = originalFindUniqueClaim;
      prisma.pipelineRun.findUnique = originalFindUniquePipeline;
      prisma.$transaction = originalTransaction;

      await retryOrchestrationWorker.close();
    }

    logger.info("test", "All Retry Orchestrator tests passed!");
  } catch (e: any) {
    logger.error("test", "Test failed", { error: e.message, stack: e.stack });
    process.exit(1);
  }
}

runTests();
