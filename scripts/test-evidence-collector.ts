import { test } from "node:test";
import * as assert from "node:assert";

import { prisma } from "../src/lib/db/client";
import { collectEvidenceForClaim } from "../src/agents/evidence-collector/index";

test("Evidence Collector correctly filters relevance by implicated files", async () => {
  // 1. Setup Data
  const user = await prisma.user.create({
    data: {
      supabaseUserId: "test-evidence-user",
      githubId: "test-evidence-git",
      login: "testevidence",
    },
  });

  const repo = await prisma.repository.create({
    data: {
      userId: user.id,
      githubId: "repo-evidence-1",
      owner: "testevidence",
      name: "repo1",
      fullName: "testevidence/repo1",
    },
  });

  const pr = await prisma.pullRequest.create({
    data: {
      repositoryId: repo.id,
      number: 100,
      title: "Test PR",
      authorLogin: "testevidence",
      status: "open",
    },
  });

  await prisma.fileChange.create({
    data: {
      pullRequestId: pr.id,
      path: "src/foo.ts",
      status: "modified",
      additions: 10,
      deletions: 5,
    },
  });

  const claim = await prisma.claim.create({
    data: {
      pullRequestId: pr.id,
      text: "Fixes foo",
      category: "bugfix",
      confidence: 0.9,
      filesImplicated: ["src/foo.ts"],
    },
  });

  const plan = await prisma.verificationPlan.create({
    data: {
      claimId: claim.id,
      status: "planned",
    },
  });

  // Test check
  const testCheck = await prisma.verificationCheck.create({
    data: {
      verificationPlanId: plan.id,
      type: "test",
      target: "all",
      rationale: "run all tests",
      status: "completed",
      passedCount: 5,
      failedCount: 1,
      failingTestNames: ["src/foo.test.ts"],
    },
  });

  await prisma.verificationRun.create({
    data: {
      verificationCheckId: testCheck.id,
      status: "executed_success",
    },
  });

  // Coverage check
  const covCheck = await prisma.verificationCheck.create({
    data: {
      verificationPlanId: plan.id,
      type: "coverage",
      target: "all",
      rationale: "get coverage",
      status: "completed",
      coveragePercentages: {
        "src/foo.ts": 100,
        "src/bar.ts": 50, // Irrelevant file!
      },
    },
  });

  await prisma.verificationRun.create({
    data: {
      verificationCheckId: covCheck.id,
      status: "executed_success",
    },
  });

  // Lint check
  const lintCheck = await prisma.verificationCheck.create({
    data: {
      verificationPlanId: plan.id,
      type: "static-analysis",
      target: "all",
      rationale: "lint everything",
      status: "completed",
      lintIssues: [
        { file: "src/foo.ts", line: 10, rule: "no-any", severity: "error" },
        { file: "src/bar.ts", line: 20, rule: "no-console", severity: "warning" }, // Irrelevant file!
      ],
    },
  });

  await prisma.verificationRun.create({
    data: {
      verificationCheckId: lintCheck.id,
      status: "executed_success",
    },
  });

  // 2. Execute
  const bundle = await collectEvidenceForClaim(claim.id);

  // 3. Verify
  assert.strictEqual(bundle.status, "has_evidence");

  // Diff evidence should only contain src/foo.ts
  assert.strictEqual(bundle.diffEvidence.length, 1);
  assert.strictEqual(bundle.diffEvidence[0]?.path, "src/foo.ts");

  // Test evidence passes through directly
  assert.strictEqual(bundle.testEvidence.length, 1);
  assert.strictEqual(bundle.testEvidence[0]?.failedCount, 1);

  // Coverage evidence should ONLY include src/foo.ts
  assert.strictEqual(bundle.coverageEvidence.length, 1);
  assert.strictEqual(bundle.coverageEvidence[0]?.percentages["src/foo.ts"], 100);
  assert.strictEqual(bundle.coverageEvidence[0]?.percentages["src/bar.ts"], undefined);

  // Static analysis evidence should ONLY include src/foo.ts
  assert.strictEqual(bundle.staticAnalysisEvidence.length, 1);
  assert.strictEqual(bundle.staticAnalysisEvidence[0]?.issues.length, 1);
  assert.strictEqual(bundle.staticAnalysisEvidence[0]?.issues[0]?.file, "src/foo.ts");

  // Cleanup
  await prisma.user.delete({ where: { id: user.id } });
});

test("Evidence Collector handles 'no_evidence' correctly", async () => {
  const user = await prisma.user.create({
    data: {
      supabaseUserId: "test-evidence-user2",
      githubId: "test-evidence-git2",
      login: "testevidence2",
    },
  });
  const repo = await prisma.repository.create({
    data: {
      userId: user.id,
      githubId: "repo-evidence-2",
      owner: "test",
      name: "repo2",
      fullName: "test/repo2",
    },
  });
  const pr = await prisma.pullRequest.create({
    data: {
      repositoryId: repo.id,
      number: 101,
      title: "Test PR2",
      authorLogin: "test",
      status: "open",
    },
  });
  const claim = await prisma.claim.create({
    data: {
      pullRequestId: pr.id,
      text: "No evidence",
      category: "other",
      confidence: 0.9,
      filesImplicated: ["missing.ts"],
    },
  });

  const bundle = await collectEvidenceForClaim(claim.id);

  assert.strictEqual(bundle.status, "no_evidence");
  assert.strictEqual(bundle.diffEvidence.length, 0);
  assert.strictEqual(bundle.testEvidence.length, 0);

  // Cleanup
  await prisma.user.delete({ where: { id: user.id } });
});
