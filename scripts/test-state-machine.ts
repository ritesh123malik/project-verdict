import { transitionPipelineState, PipelineState } from "../src/lib/pipeline/state-machine";
import { createPipelineRun } from "../src/lib/pipeline/pipeline-run";
import { prisma } from "../src/lib/db/client";
import { logger } from "../src/lib/logger";

async function run() {
  logger.info("test", "Starting State Machine integration test");

  // Create a dummy user, repo, and PR for testing
  const user = await prisma.user.upsert({
    where: { githubId: "test-user-id" },
    update: {},
    create: {
      githubId: "test-user-id",
      supabaseUserId: "test-user-id",
      login: "testuser",
      name: "Test User",
    },
  });

  const repo = await prisma.repository.upsert({
    where: { fullName: "testuser/test-repo" },
    update: {},
    create: {
      userId: user.id,
      githubId: "test-repo-id",
      owner: "testuser",
      name: "test-repo",
      fullName: "testuser/test-repo",
    },
  });

  const pullRequest = await prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: repo.id, number: 999 } },
    update: { status: "open" },
    create: {
      repositoryId: repo.id,
      number: 999,
      title: "Test PR",
      authorLogin: "testuser",
      status: "open",
    },
  });

  // 1. Create pipeline run
  const run = await createPipelineRun(pullRequest.id);
  logger.info("test", `Created pipeline run ${run.id}`);

  // 2. Validate successful transition
  const success = await transitionPipelineState(run.id, PipelineState.PARSING);
  if (!success) throw new Error("Expected transition to succeed");

  // 3. Validate illegal transition
  const illegalSuccess = await transitionPipelineState(run.id, PipelineState.COLLECTING_EVIDENCE);
  if (illegalSuccess) throw new Error("Expected illegal transition to fail");

  // 4. Verify DB state
  const dbRun = await prisma.pipelineRun.findUnique({
    where: { id: run.id },
    include: { stateTransitions: { orderBy: { createdAt: "asc" } } },
  });

  if (dbRun?.status !== PipelineState.PARSING) {
    throw new Error(`Expected status to be parsing, got ${dbRun?.status}`);
  }

  if (dbRun?.stateTransitions.length !== 1) {
    throw new Error(`Expected exactly 1 transition logged, got ${dbRun?.stateTransitions.length}`);
  }

  logger.info("test", "State Machine integration test passed!");
  process.exit(0);
}

run().catch((err) => {
  logger.error("test", "Test failed", { error: err.message });
  process.exit(1);
});
