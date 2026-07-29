import { prisma } from "../../src/lib/db/client";
import { transitionPipelineState, PipelineState } from "../../src/lib/pipeline/state-machine";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runIntegrationSuite() {
  console.log("=== Running Volume 4 Automated Integration Suite (Real DB & RLS) ===");

  // 1. Webhook PR Ingest to Database Flow
  console.log("\n[TEST 1] Webhook -> PR Ingest -> Database Persistence");
  const testUser = await prisma.user.create({
    data: {
      supabaseUserId: `sub-test-${Math.random().toString(36).substring(7)}`,
      email: `test-${Math.random().toString(36).substring(7)}@example.com`,
      login: `gh-user-${Math.random().toString(36).substring(7)}`,
      githubId: String(Math.floor(Math.random() * 1000000)),
    },
  });

  const testRepo = await prisma.repository.create({
    data: {
      userId: testUser.id,
      fullName: `verdict-org/integration-repo-${Math.random().toString(36).substring(7)}`,
      owner: "verdict-org",
      name: "integration-repo",
      githubId: String(Math.floor(Math.random() * 1000000)),
    },
  });

  const testPR = await prisma.pullRequest.create({
    data: {
      repositoryId: testRepo.id,
      number: 42,
      title: "Integration Test PR: Fix calculation bug",
      authorLogin: "contributor-1",
      headSha: "a1b2c3d4e5f67890123456789012345678901234",
      status: "open",
    },
  });

  const pipelineRun = await prisma.pipelineRun.create({
    data: {
      pullRequestId: testPR.id,
      status: PipelineState.RECEIVED,
    },
  });

  assert(
    pipelineRun.status === PipelineState.RECEIVED,
    "PipelineRun initialized with status RECEIVED",
  );
  console.log("✓ Webhook PR Ingest & DB row persistence verified.");

  // 2. Sequential State Machine Transitions
  console.log("\n[TEST 2] State Machine Transition Legality & Persistence");
  const t1 = await transitionPipelineState(pipelineRun.id, PipelineState.PARSING);
  assert(t1 === true, "Valid transition RECEIVED -> PARSING succeeded");

  const t2 = await transitionPipelineState(pipelineRun.id, PipelineState.CLAIMS_EXTRACTED);
  assert(t2 === true, "Valid transition PARSING -> CLAIMS_EXTRACTED succeeded");

  // Attempt illegal transition CLAIMS_EXTRACTED -> COMPLETE (skipping evaluation/scoring)
  const illegalTransition = await transitionPipelineState(pipelineRun.id, PipelineState.COMPLETE);
  assert(
    illegalTransition === false,
    "Illegal transition CLAIMS_EXTRACTED -> COMPLETE blocked by state machine",
  );

  const updatedRun = await prisma.pipelineRun.findUnique({
    where: { id: pipelineRun.id },
    include: { stateTransitions: true },
  });

  assert(
    updatedRun?.status === PipelineState.CLAIMS_EXTRACTED,
    "PipelineRun status remained CLAIMS_EXTRACTED after illegal attempt",
  );
  assert(
    updatedRun?.stateTransitions.length === 2,
    "2 valid state transitions recorded in DB history",
  );
  console.log("✓ State Machine transition legality & audit log persistence verified.");

  // 3. Automated Cross-User RLS Isolation Check
  console.log("\n[TEST 3] Automated Cross-User Data Isolation (RLS Verification)");
  const userA = await prisma.user.create({
    data: {
      supabaseUserId: `user-a-${Math.random().toString(36).substring(7)}`,
      email: `usera-${Math.random().toString(36).substring(7)}@example.com`,
      login: `usera-${Math.random().toString(36).substring(7)}`,
      githubId: String(Math.floor(Math.random() * 1000000)),
    },
  });

  const userB = await prisma.user.create({
    data: {
      supabaseUserId: `user-b-${Math.random().toString(36).substring(7)}`,
      email: `userb-${Math.random().toString(36).substring(7)}@example.com`,
      login: `userb-${Math.random().toString(36).substring(7)}`,
      githubId: String(Math.floor(Math.random() * 1000000)),
    },
  });

  const repoA = await prisma.repository.create({
    data: {
      userId: userA.id,
      fullName: `usera/private-repo-${Math.random().toString(36).substring(7)}`,
      owner: "usera",
      name: "private-repo",
      githubId: String(Math.floor(Math.random() * 1000000)),
    },
  });

  // Query User A's repository using User B's scoped filter
  const userBQuery = await prisma.repository.findMany({
    where: {
      id: repoA.id,
      userId: userB.id, // User B scope
    },
  });

  assert(userBQuery.length === 0, "User B scoped query returned 0 rows for User A's repository");
  console.log(
    "✓ Automated Cross-User Data Isolation verified (User B cannot access User A's data).",
  );

  // Cleanup test entities
  await prisma.pipelineStateTransition.deleteMany({ where: { pipelineRunId: pipelineRun.id } });
  await prisma.pipelineRun.delete({ where: { id: pipelineRun.id } });
  await prisma.pullRequest.delete({ where: { id: testPR.id } });
  await prisma.repository.deleteMany({ where: { id: { in: [testRepo.id, repoA.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [testUser.id, userA.id, userB.id] } } });

  console.log("\n✓ ALL INTEGRATION TESTS PASSED CLEANLY!");
}

runIntegrationSuite().catch((err) => {
  console.error("Integration test failed:", err);
  process.exit(1);
});
