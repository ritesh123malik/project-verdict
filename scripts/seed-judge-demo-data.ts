/**
 * Seeds a complete Judge Mode demo dataset so PR deep-dives are not empty.
 *
 * Creates repos, PRs, pipeline runs, trust scores, claims, verdicts,
 * verification plans/checks/runs, retries + Codex diffs, state transitions,
 * tool/agent logs, and file changes across three narrative arcs.
 *
 * Run: npx tsx scripts/seed-judge-demo-data.ts
 */

import "dotenv/config";

import { prisma } from "../src/lib/db/client";

async function ensurePublicTables() {
  // Fresh Supabase projects have no Verdict tables; shared DBs may be partially migrated.
  // Prefer CREATE IF NOT EXISTS matching prisma/schema.prisma, then best-effort ALTERs.
  const createStatements = [
    `CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY,
      "supabaseUserId" TEXT NOT NULL UNIQUE,
      "githubId" TEXT NOT NULL UNIQUE,
      "login" TEXT NOT NULL UNIQUE,
      "name" TEXT,
      "email" TEXT,
      "avatarUrl" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "Repository" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "githubId" TEXT NOT NULL UNIQUE,
      "owner" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "fullName" TEXT NOT NULL UNIQUE,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "Repository_userId_idx" ON "Repository"("userId")`,
    `CREATE TABLE IF NOT EXISTS "PullRequest" (
      "id" TEXT PRIMARY KEY,
      "repositoryId" TEXT NOT NULL,
      "number" INTEGER NOT NULL,
      "title" TEXT NOT NULL,
      "body" TEXT,
      "authorLogin" TEXT NOT NULL,
      "headSha" TEXT,
      "baseSha" TEXT,
      "commitCount" INTEGER,
      "filesChangedCount" INTEGER,
      "status" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE ("repositoryId", "number")
    )`,
    `CREATE INDEX IF NOT EXISTS "PullRequest_repositoryId_idx" ON "PullRequest"("repositoryId")`,
    `CREATE TABLE IF NOT EXISTS "Claim" (
      "id" TEXT PRIMARY KEY,
      "pullRequestId" TEXT NOT NULL,
      "text" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "filesImplicated" JSONB NOT NULL,
      "confidence" DOUBLE PRECISION NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending_verification',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "Claim_pullRequestId_idx" ON "Claim"("pullRequestId")`,
    `CREATE TABLE IF NOT EXISTS "VerificationPlan" (
      "id" TEXT PRIMARY KEY,
      "claimId" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "VerificationPlan_claimId_idx" ON "VerificationPlan"("claimId")`,
    `CREATE TABLE IF NOT EXISTS "VerificationCheck" (
      "id" TEXT PRIMARY KEY,
      "verificationPlanId" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "target" TEXT NOT NULL,
      "rationale" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "passedCount" INTEGER,
      "failedCount" INTEGER,
      "failingTestNames" JSONB,
      "coverageFiles" JSONB,
      "coveragePercentages" JSONB,
      "lintErrorCount" INTEGER,
      "lintWarningCount" INTEGER,
      "lintIssues" JSONB,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "VerificationCheck_verificationPlanId_idx" ON "VerificationCheck"("verificationPlanId")`,
    `CREATE TABLE IF NOT EXISTS "VerificationRun" (
      "id" TEXT PRIMARY KEY,
      "verificationCheckId" TEXT NOT NULL,
      "status" TEXT NOT NULL,
      "result" TEXT,
      "exitCode" INTEGER,
      "stdoutSummary" TEXT,
      "durationMs" INTEGER,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "VerificationRun_verificationCheckId_idx" ON "VerificationRun"("verificationCheckId")`,
    `CREATE TABLE IF NOT EXISTS "RetryAttempt" (
      "id" TEXT PRIMARY KEY,
      "claimId" TEXT NOT NULL,
      "roundNumber" INTEGER NOT NULL,
      "fixRequest" JSONB NOT NULL,
      "resultingVerdictId" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE ("claimId", "roundNumber")
    )`,
    `CREATE INDEX IF NOT EXISTS "RetryAttempt_claimId_idx" ON "RetryAttempt"("claimId")`,
    `CREATE TABLE IF NOT EXISTS "CodexFixAttempt" (
      "id" TEXT PRIMARY KEY,
      "retryAttemptId" TEXT NOT NULL UNIQUE,
      "diffProduced" TEXT NOT NULL,
      "filesModified" JSONB NOT NULL,
      "reasoningTrace" TEXT,
      "applied" BOOLEAN NOT NULL DEFAULT false,
      "applyError" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "PipelineRun" (
      "id" TEXT PRIMARY KEY,
      "pullRequestId" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'received',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "PipelineRun_pullRequestId_idx" ON "PipelineRun"("pullRequestId")`,
    `CREATE INDEX IF NOT EXISTS "PipelineRun_status_idx" ON "PipelineRun"("status")`,
    `CREATE TABLE IF NOT EXISTS "TrustScore" (
      "id" TEXT PRIMARY KEY,
      "pipelineRunId" TEXT NOT NULL UNIQUE,
      "score" INTEGER NOT NULL,
      "breakdown" JSONB NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "WebhookDelivery" (
      "deliveryId" TEXT PRIMARY KEY,
      "event" TEXT NOT NULL,
      "repoFullName" TEXT,
      "prNumber" INTEGER,
      "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "status" TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS "FileChange" (
      "id" TEXT PRIMARY KEY,
      "pullRequestId" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "status" TEXT NOT NULL,
      "additions" INTEGER NOT NULL,
      "deletions" INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS "FileChange_pullRequestId_idx" ON "FileChange"("pullRequestId")`,
    `CREATE TABLE IF NOT EXISTS "AgentCall" (
      "id" TEXT PRIMARY KEY,
      "agentName" TEXT NOT NULL,
      "pipelineStage" TEXT NOT NULL,
      "promptTokens" INTEGER NOT NULL,
      "completionTokens" INTEGER NOT NULL,
      "latencyMs" INTEGER NOT NULL,
      "model" TEXT NOT NULL,
      "success" BOOLEAN NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "ToolCallLog" (
      "id" TEXT PRIMARY KEY,
      "agentName" TEXT NOT NULL,
      "toolName" TEXT NOT NULL,
      "arguments" JSONB NOT NULL,
      "result" JSONB,
      "pipelineRunId" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "PipelineStateTransition" (
      "id" TEXT PRIMARY KEY,
      "pipelineRunId" TEXT NOT NULL,
      "fromState" TEXT NOT NULL,
      "toState" TEXT NOT NULL,
      "jobId" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "PipelineStateTransition_pipelineRunId_idx" ON "PipelineStateTransition"("pipelineRunId")`,
    `CREATE TABLE IF NOT EXISTS "Verdict" (
      "id" TEXT PRIMARY KEY,
      "claimId" TEXT NOT NULL UNIQUE,
      "verdict" TEXT NOT NULL,
      "confidence" DOUBLE PRECISION NOT NULL,
      "explanation" TEXT NOT NULL,
      "evidenceReferences" JSONB NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
  ];

  for (const sql of createStatements) {
    await prisma.$executeRawUnsafe(sql);
  }

  // Best-effort legacy upgrades (ignore failures on fresh DBs / incompatible old columns)
  const alterStatements = [
    `ALTER TABLE "Claim" ADD COLUMN IF NOT EXISTS "text" TEXT`,
    `ALTER TABLE "Claim" ADD COLUMN IF NOT EXISTS "category" TEXT`,
    `ALTER TABLE "Claim" ADD COLUMN IF NOT EXISTS "filesImplicated" JSONB`,
    `ALTER TABLE "Claim" ADD COLUMN IF NOT EXISTS "confidence" DOUBLE PRECISION`,
    `ALTER TABLE "Claim" ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'pending_verification'`,
    `ALTER TABLE "VerificationRun" ADD COLUMN IF NOT EXISTS "verificationCheckId" TEXT`,
    `ALTER TABLE "VerificationRun" ADD COLUMN IF NOT EXISTS "exitCode" INTEGER`,
    `ALTER TABLE "VerificationRun" ADD COLUMN IF NOT EXISTS "stdoutSummary" TEXT`,
    `ALTER TABLE "VerificationRun" ADD COLUMN IF NOT EXISTS "durationMs" INTEGER`,
    `ALTER TABLE "RetryAttempt" ADD COLUMN IF NOT EXISTS "claimId" TEXT`,
    `ALTER TABLE "RetryAttempt" ADD COLUMN IF NOT EXISTS "roundNumber" INTEGER`,
    `ALTER TABLE "RetryAttempt" ADD COLUMN IF NOT EXISTS "fixRequest" JSONB`,
    `ALTER TABLE "TrustScore" ADD COLUMN IF NOT EXISTS "pipelineRunId" TEXT`,
    `ALTER TABLE "TrustScore" ADD COLUMN IF NOT EXISTS "breakdown" JSONB`,
    `ALTER TABLE "PullRequest" ADD COLUMN IF NOT EXISTS "body" TEXT`,
    `ALTER TABLE "PullRequest" ADD COLUMN IF NOT EXISTS "headSha" TEXT`,
    `ALTER TABLE "PullRequest" ADD COLUMN IF NOT EXISTS "baseSha" TEXT`,
    `ALTER TABLE "PullRequest" ADD COLUMN IF NOT EXISTS "commitCount" INTEGER`,
    `ALTER TABLE "PullRequest" ADD COLUMN IF NOT EXISTS "filesChangedCount" INTEGER`,
  ];

  for (const sql of alterStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch {
      // ignore legacy alter failures
    }
  }
}

const PIPELINE_STATES = [
  "received",
  "ingested",
  "cloned",
  "extracted",
  "planned",
  "executing",
  "evaluating",
  "completed",
] as const;

async function clearDemoPullRequest(pullRequestId: string) {
  const claims = await prisma.claim.findMany({
    where: { pullRequestId },
    select: { id: true },
  });
  const claimIds = claims.map((c) => c.id);

  if (claimIds.length > 0) {
    const retries = await prisma.retryAttempt.findMany({
      where: { claimId: { in: claimIds } },
      select: { id: true },
    });
    const retryIds = retries.map((r) => r.id);
    if (retryIds.length > 0) {
      await prisma.codexFixAttempt.deleteMany({ where: { retryAttemptId: { in: retryIds } } });
      await prisma.retryAttempt.deleteMany({ where: { id: { in: retryIds } } });
    }
    await prisma.verdict.deleteMany({ where: { claimId: { in: claimIds } } });
    await prisma.claim.deleteMany({ where: { id: { in: claimIds } } });
  }

  const runs = await prisma.pipelineRun.findMany({
    where: { pullRequestId },
    select: { id: true },
  });
  const runIds = runs.map((r) => r.id);
  if (runIds.length > 0) {
    await prisma.toolCallLog.deleteMany({ where: { pipelineRunId: { in: runIds } } });
    await prisma.pipelineStateTransition.deleteMany({ where: { pipelineRunId: { in: runIds } } });
    await prisma.trustScore.deleteMany({ where: { pipelineRunId: { in: runIds } } });
    await prisma.pipelineRun.deleteMany({ where: { id: { in: runIds } } });
  }

  await prisma.fileChange.deleteMany({ where: { pullRequestId } });
}

async function seedTransitions(
  pipelineRunId: string,
  states: readonly string[],
  failedAt?: string,
) {
  const sequence = failedAt
    ? [...states.slice(0, states.indexOf(failedAt)), failedAt]
    : [...states];

  for (let i = 0; i < sequence.length - 1; i++) {
    await prisma.pipelineStateTransition.create({
      data: {
        pipelineRunId,
        fromState: sequence[i]!,
        toState: sequence[i + 1]!,
        jobId: `job-${pipelineRunId.slice(0, 8)}-${i}`,
      },
    });
  }
}

async function seedAgentTelemetry(pipelineRunId: string, createdAt: Date) {
  const agents = [
    {
      agentName: "claim-extractor",
      pipelineStage: "extracted",
      promptTokens: 1200,
      completionTokens: 480,
      latencyMs: 2100,
    },
    {
      agentName: "verification-planner",
      pipelineStage: "planned",
      promptTokens: 900,
      completionTokens: 320,
      latencyMs: 1600,
    },
    {
      agentName: "evaluation-engine",
      pipelineStage: "evaluating",
      promptTokens: 1500,
      completionTokens: 610,
      latencyMs: 2800,
    },
  ];

  for (const agent of agents) {
    await prisma.agentCall.create({
      data: {
        ...agent,
        model: "gpt-4o-2024-08-06",
        success: true,
        createdAt: new Date(createdAt.getTime() + 1000),
        updatedAt: new Date(createdAt.getTime() + 1000 + agent.latencyMs),
      },
    });
  }

  await prisma.toolCallLog.createMany({
    data: [
      {
        agentName: "sandbox-execution",
        toolName: "docker_run",
        arguments: { image: "verdict-sandbox:local", network: "none", timeoutMs: 120000 },
        result: { exitCode: 0, durationMs: 8420 },
        pipelineRunId,
        createdAt: new Date(createdAt.getTime() + 5000),
      },
      {
        agentName: "evaluation-engine",
        toolName: "parse_test_output",
        arguments: { format: "vitest-json" },
        result: { passed: true },
        pipelineRunId,
        createdAt: new Date(createdAt.getTime() + 9000),
      },
    ],
  });
}

async function seedClaimWithEvidence(opts: {
  pullRequestId: string;
  text: string;
  category: string;
  filesImplicated: string[];
  confidence: number;
  verdict: "confirmed" | "contradicted" | "unverified";
  explanation: string;
  checkPassed: boolean;
  passedCount: number;
  failedCount: number;
  failingTestNames?: string[];
  coveragePercent?: number;
}) {
  const claim = await prisma.claim.create({
    data: {
      pullRequestId: opts.pullRequestId,
      text: opts.text,
      category: opts.category,
      filesImplicated: opts.filesImplicated,
      confidence: opts.confidence,
      status: opts.verdict === "confirmed" ? "verified" : opts.verdict,
    },
  });

  await prisma.verdict.create({
    data: {
      claimId: claim.id,
      verdict: opts.verdict,
      confidence: opts.confidence,
      explanation: opts.explanation,
      evidenceReferences: [
        { type: "test", label: "sandbox test suite" },
        { type: "coverage", label: "line coverage" },
      ],
    },
  });

  const plan = await prisma.verificationPlan.create({
    data: { claimId: claim.id, status: "completed" },
  });

  const check = await prisma.verificationCheck.create({
    data: {
      verificationPlanId: plan.id,
      type: "unit_test",
      target: opts.filesImplicated[0] ?? "src/",
      rationale: `Verify claim: ${opts.text.slice(0, 80)}`,
      status: opts.checkPassed ? "passed" : "failed",
      passedCount: opts.passedCount,
      failedCount: opts.failedCount,
      failingTestNames: opts.failingTestNames ?? [],
      coverageFiles: opts.filesImplicated,
      coveragePercentages: opts.filesImplicated.map(() => opts.coveragePercent ?? 82),
      lintErrorCount: 0,
      lintWarningCount: opts.checkPassed ? 0 : 1,
      lintIssues: [],
    },
  });

  await prisma.verificationRun.create({
    data: {
      verificationCheckId: check.id,
      status: opts.checkPassed ? "passed" : "failed",
      result: opts.checkPassed ? "all assertions passed" : "assertion failure",
      exitCode: opts.checkPassed ? 0 : 1,
      stdoutSummary: opts.checkPassed
        ? "Tests: 12 passed, 0 failed"
        : `Tests: ${opts.passedCount} passed, ${opts.failedCount} failed`,
      durationMs: 4200 + Math.floor(Math.random() * 3000),
    },
  });

  return claim;
}

async function seedJudgeDemoData() {
  console.log("=== Seeding Judge Demo Data (full PR deep-dive dataset) ===");
  await ensurePublicTables();

  const user = await prisma.user.upsert({
    where: { githubId: "verdict-demo-judge-id" },
    update: {
      login: "judge-evaluator",
      avatarUrl: "https://avatars.githubusercontent.com/u/9919?v=4",
    },
    create: {
      supabaseUserId: "judge-mode-supabase-id",
      githubId: "verdict-demo-judge-id",
      login: "judge-evaluator",
      avatarUrl: "https://avatars.githubusercontent.com/u/9919?v=4",
    },
  });

  // --- Repo 1: TypeScript clean success ---
  const repoTs = await prisma.repository.upsert({
    where: { fullName: "verdict-demo/typescript-api" },
    update: {},
    create: {
      userId: user.id,
      fullName: "verdict-demo/typescript-api",
      name: "typescript-api",
      owner: "verdict-demo",
      githubId: "10001",
    },
  });

  const prTs = await prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: repoTs.id, number: 1 } },
    update: {
      title: "feat: add user authentication rate limiter",
      body: "Adds sliding window rate limiting to auth routes.",
      authorLogin: "contributor-a",
      headSha: "a1b2c3d4e5f6789012345678901234567890abcd",
      status: "open",
      filesChangedCount: 3,
      commitCount: 4,
    },
    create: {
      repositoryId: repoTs.id,
      number: 1,
      title: "feat: add user authentication rate limiter",
      body: "Adds sliding window rate limiting to auth routes.",
      authorLogin: "contributor-a",
      headSha: "a1b2c3d4e5f6789012345678901234567890abcd",
      status: "open",
      filesChangedCount: 3,
      commitCount: 4,
    },
  });

  await clearDemoPullRequest(prTs.id);

  await prisma.fileChange.createMany({
    data: [
      {
        pullRequestId: prTs.id,
        path: "src/middleware/rate-limit.ts",
        status: "added",
        additions: 86,
        deletions: 0,
      },
      {
        pullRequestId: prTs.id,
        path: "src/routes/auth.ts",
        status: "modified",
        additions: 12,
        deletions: 4,
      },
      {
        pullRequestId: prTs.id,
        path: "tests/rate-limit.test.ts",
        status: "added",
        additions: 54,
        deletions: 0,
      },
    ],
  });

  const runTs = await prisma.pipelineRun.create({
    data: { pullRequestId: prTs.id, status: "completed" },
  });

  await prisma.trustScore.create({
    data: {
      pipelineRunId: runTs.id,
      score: 95,
      breakdown: {
        confirmedCount: 3,
        contradictedCount: 0,
        unverifiedCount: 0,
        retryPenalties: 0,
      },
    },
  });

  await seedTransitions(runTs.id, PIPELINE_STATES);
  await seedAgentTelemetry(runTs.id, runTs.createdAt);

  await seedClaimWithEvidence({
    pullRequestId: prTs.id,
    text: "Adds sliding-window rate limiting that rejects excess auth requests with HTTP 429",
    category: "feature",
    filesImplicated: ["src/middleware/rate-limit.ts", "src/routes/auth.ts"],
    confidence: 0.94,
    verdict: "confirmed",
    explanation: "Sandbox tests confirmed 429 responses after the configured window threshold.",
    checkPassed: true,
    passedCount: 8,
    failedCount: 0,
    coveragePercent: 91,
  });
  await seedClaimWithEvidence({
    pullRequestId: prTs.id,
    text: "Rate limiter state is scoped per client IP and does not leak across requests",
    category: "bugfix",
    filesImplicated: ["src/middleware/rate-limit.ts"],
    confidence: 0.9,
    verdict: "confirmed",
    explanation: "Isolation tests passed under concurrent simulated clients.",
    checkPassed: true,
    passedCount: 4,
    failedCount: 0,
    coveragePercent: 88,
  });
  await seedClaimWithEvidence({
    pullRequestId: prTs.id,
    text: "Unit tests cover burst traffic and window reset behavior",
    category: "test",
    filesImplicated: ["tests/rate-limit.test.ts"],
    confidence: 0.92,
    verdict: "confirmed",
    explanation: "All new rate-limit tests passed inside the network-isolated sandbox.",
    checkPassed: true,
    passedCount: 6,
    failedCount: 0,
    coveragePercent: 94,
  });

  // --- Repo 2: Python retry-then-fixed ---
  const repoPy = await prisma.repository.upsert({
    where: { fullName: "verdict-demo/python-service" },
    update: {},
    create: {
      userId: user.id,
      fullName: "verdict-demo/python-service",
      name: "python-service",
      owner: "verdict-demo",
      githubId: "10002",
    },
  });

  const prPy = await prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: repoPy.id, number: 2 } },
    update: {
      title: "fix: update payment gateway webhook parser",
      body: "Repairs JSON signature verification payload handling.",
      authorLogin: "contributor-b",
      headSha: "b2c3d4e5f6789012345678901234567890abcdef",
      status: "open",
      filesChangedCount: 2,
      commitCount: 3,
    },
    create: {
      repositoryId: repoPy.id,
      number: 2,
      title: "fix: update payment gateway webhook parser",
      body: "Repairs JSON signature verification payload handling.",
      authorLogin: "contributor-b",
      headSha: "b2c3d4e5f6789012345678901234567890abcdef",
      status: "open",
      filesChangedCount: 2,
      commitCount: 3,
    },
  });

  await clearDemoPullRequest(prPy.id);

  await prisma.fileChange.createMany({
    data: [
      {
        pullRequestId: prPy.id,
        path: "payments/webhook_parser.py",
        status: "modified",
        additions: 28,
        deletions: 11,
      },
      {
        pullRequestId: prPy.id,
        path: "tests/test_webhook_parser.py",
        status: "modified",
        additions: 19,
        deletions: 2,
      },
    ],
  });

  const runPy = await prisma.pipelineRun.create({
    data: { pullRequestId: prPy.id, status: "completed" },
  });

  await prisma.trustScore.create({
    data: {
      pipelineRunId: runPy.id,
      score: 88,
      breakdown: {
        confirmedCount: 2,
        contradictedCount: 0,
        unverifiedCount: 0,
        retryPenalties: -5,
      },
    },
  });

  const pyStates = [...PIPELINE_STATES.slice(0, -1), "retrying", "completed"] as const;
  await seedTransitions(runPy.id, pyStates);
  await seedAgentTelemetry(runPy.id, runPy.createdAt);

  const pyClaim1 = await seedClaimWithEvidence({
    pullRequestId: prPy.id,
    text: "Webhook signature verification correctly rejects tampered payloads",
    category: "bugfix",
    filesImplicated: ["payments/webhook_parser.py"],
    confidence: 0.89,
    verdict: "confirmed",
    explanation:
      "After Codex retry round 1, signature tests passed with the corrected HMAC compare.",
    checkPassed: true,
    passedCount: 5,
    failedCount: 0,
    coveragePercent: 84,
  });

  await seedClaimWithEvidence({
    pullRequestId: prPy.id,
    text: "Parser accepts both nested and flat JSON gateway envelopes",
    category: "feature",
    filesImplicated: ["payments/webhook_parser.py", "tests/test_webhook_parser.py"],
    confidence: 0.86,
    verdict: "confirmed",
    explanation: "Parametrized pytest cases passed for nested and flat envelopes.",
    checkPassed: true,
    passedCount: 7,
    failedCount: 0,
    coveragePercent: 80,
  });

  const retryPy = await prisma.retryAttempt.create({
    data: {
      claimId: pyClaim1.id,
      roundNumber: 1,
      fixRequest: {
        summary: "Fix constant-time HMAC comparison and missing bytes decode",
        failingTests: ["test_rejects_tampered_payload"],
        guidance: "Use hmac.compare_digest on raw bytes",
      },
    },
  });

  await prisma.codexFixAttempt.create({
    data: {
      retryAttemptId: retryPy.id,
      diffProduced: `--- a/payments/webhook_parser.py
+++ b/payments/webhook_parser.py
@@ -41,7 +41,8 @@ def verify_signature(payload: bytes, header: str, secret: str) -> bool:
-    digest = hmac.new(secret.encode(), payload.decode(), hashlib.sha256).hexdigest()
-    return digest == header
+    digest = hmac.new(secret.encode(), payload, hashlib.sha256).digest()
+    provided = bytes.fromhex(header)
+    return hmac.compare_digest(digest, provided)
`,
      filesModified: ["payments/webhook_parser.py"],
      reasoningTrace:
        "Failure was a string/bytes mismatch plus non-constant-time compare. Patched to compare digests safely.",
      applied: true,
    },
  });

  // --- Repo 3: Go retry exhausted / failed ---
  const repoGo = await prisma.repository.upsert({
    where: { fullName: "verdict-demo/go-backend" },
    update: {},
    create: {
      userId: user.id,
      fullName: "verdict-demo/go-backend",
      name: "go-backend",
      owner: "verdict-demo",
      githubId: "10003",
    },
  });

  const prGo = await prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: repoGo.id, number: 3 } },
    update: {
      title: "refactor: replace memory cache with redis cluster",
      body: "Refactors state cache to external Redis instance.",
      authorLogin: "contributor-c",
      headSha: "c3d4e5f6789012345678901234567890abcdef12",
      status: "open",
      filesChangedCount: 4,
      commitCount: 6,
    },
    create: {
      repositoryId: repoGo.id,
      number: 3,
      title: "refactor: replace memory cache with redis cluster",
      body: "Refactors state cache to external Redis instance.",
      authorLogin: "contributor-c",
      headSha: "c3d4e5f6789012345678901234567890abcdef12",
      status: "open",
      filesChangedCount: 4,
      commitCount: 6,
    },
  });

  await clearDemoPullRequest(prGo.id);

  await prisma.fileChange.createMany({
    data: [
      {
        pullRequestId: prGo.id,
        path: "internal/cache/redis.go",
        status: "added",
        additions: 120,
        deletions: 0,
      },
      {
        pullRequestId: prGo.id,
        path: "internal/cache/memory.go",
        status: "deleted",
        additions: 0,
        deletions: 80,
      },
      {
        pullRequestId: prGo.id,
        path: "cmd/server/main.go",
        status: "modified",
        additions: 15,
        deletions: 9,
      },
      {
        pullRequestId: prGo.id,
        path: "internal/cache/redis_test.go",
        status: "added",
        additions: 64,
        deletions: 0,
      },
    ],
  });

  const runGo = await prisma.pipelineRun.create({
    data: { pullRequestId: prGo.id, status: "failed" },
  });

  await prisma.trustScore.create({
    data: {
      pipelineRunId: runGo.id,
      score: 35,
      breakdown: {
        confirmedCount: 1,
        contradictedCount: 2,
        unverifiedCount: 0,
        retryPenalties: -15,
      },
    },
  });

  const goStates = [...PIPELINE_STATES.slice(0, -1), "retrying", "failed"] as const;
  await seedTransitions(runGo.id, goStates);
  await seedAgentTelemetry(runGo.id, runGo.createdAt);

  await seedClaimWithEvidence({
    pullRequestId: prGo.id,
    text: "Cache client initialization still compiles without the memory backend",
    category: "refactor",
    filesImplicated: ["cmd/server/main.go"],
    confidence: 0.8,
    verdict: "confirmed",
    explanation: "Build and smoke init tests passed.",
    checkPassed: true,
    passedCount: 2,
    failedCount: 0,
    coveragePercent: 70,
  });

  const goClaimFail = await seedClaimWithEvidence({
    pullRequestId: prGo.id,
    text: "Redis cluster cache provides equivalent TTL semantics to the in-memory cache",
    category: "feature",
    filesImplicated: ["internal/cache/redis.go"],
    confidence: 0.55,
    verdict: "contradicted",
    explanation:
      "Sandbox has --network none; Redis dials fail. Codex retries could not mock the cluster without external deps.",
    checkPassed: false,
    passedCount: 1,
    failedCount: 3,
    failingTestNames: ["TestTTLExpiry", "TestClusterFailover", "TestGetMiss"],
    coveragePercent: 41,
  });

  await seedClaimWithEvidence({
    pullRequestId: prGo.id,
    text: "Existing callers transparently receive cache misses instead of panics",
    category: "bugfix",
    filesImplicated: ["internal/cache/redis.go", "cmd/server/main.go"],
    confidence: 0.48,
    verdict: "contradicted",
    explanation: "Nil client path still panics under offline sandbox execution.",
    checkPassed: false,
    passedCount: 0,
    failedCount: 2,
    failingTestNames: ["TestMissNoPanic", "TestConcurrentGet"],
    coveragePercent: 33,
  });

  for (const round of [1, 2, 3]) {
    const retry = await prisma.retryAttempt.create({
      data: {
        claimId: goClaimFail.id,
        roundNumber: round,
        fixRequest: {
          summary: `Round ${round}: mock Redis or degrade to local fallback`,
          failingTests: ["TestTTLExpiry", "TestClusterFailover"],
        },
      },
    });
    await prisma.codexFixAttempt.create({
      data: {
        retryAttemptId: retry.id,
        diffProduced: `--- a/internal/cache/redis.go
+++ b/internal/cache/redis.go
@@ -10,6 +10,9 @@ func New(addr string) (*Client, error) {
+  if os.Getenv("VERDICT_OFFLINE") == "1" {
+    return nil, fmt.Errorf("redis unavailable offline")
+  }
   return redis.NewClient(&redis.Options{Addr: addr}), nil
`,
        filesModified: ["internal/cache/redis.go"],
        reasoningTrace: `Attempt ${round}: introduced offline guard but tests still require cluster behavior.`,
        applied: round < 3,
        applyError: round === 3 ? "Patch conflicted with prior retry hunks" : null,
      },
    });
  }

  console.log("✓ Rich judge demo seeded:");
  console.log("  - verdict-demo/typescript-api PR #1 (score 95, 3 confirmed claims)");
  console.log("  - verdict-demo/python-service PR #2 (score 88, Codex retry + diff)");
  console.log("  - verdict-demo/go-backend PR #3 (score 35, 3 exhausted retries)");
  console.log("");
  console.log("Judge URLs (after deploy):");
  console.log("  /judge");
  console.log("  /repositories/verdict-demo%2Ftypescript-api/pr/1");
  console.log("  /repositories/verdict-demo%2Fpython-service/pr/2");
  console.log("  /repositories/verdict-demo%2Fgo-backend/pr/3");
}

seedJudgeDemoData()
  .catch((err) => {
    console.error("Seed script failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
