import { test } from "node:test";
import * as assert from "node:assert";
import * as fs from "fs";
import * as path from "path";
import { tmpdir } from "os";

import { prisma } from "../src/lib/db/client";
import { planVerificationForClaim } from "../src/agents/verification-planner/index";
import { __setCallWithToolsForTesting } from "../src/lib/openai/tool-call";

test("Verification Planner", async (t) => {
  // Create a dummy workspace
  const workspacePath = fs.mkdtempSync(path.join(tmpdir(), "verdict-planner-test-"));
  fs.writeFileSync(path.join(workspacePath, "real_test.ts"), "// test");

  // Setup database claim
  let claim: any;
  try {
    claim = await prisma.claim.create({
      data: {
        pullRequestId: "dummy",
        text: "Fixes the auth bug",
        category: "bugfix",
        confidence: 0.9,
        filesImplicated: ["auth.ts"],
      },
    });
  } catch (e) {
    // PR might not exist in db for foreign key constraint, we should mock Prisma or create a dummy PR
    const repo = await prisma.repository.create({
      data: {
        userId: "dummy",
        githubId: "dummy",
        owner: "dummy",
        name: "dummy",
        fullName: "dummy/dummy",
      },
    });
    const pr = await prisma.pullRequest.create({
      data: {
        repositoryId: repo.id,
        number: 1,
        title: "dummy",
        authorLogin: "dummy",
        status: "open",
      },
    });
    claim = await prisma.claim.create({
      data: {
        pullRequestId: pr.id,
        text: "Fixes the auth bug",
        category: "bugfix",
        confidence: 0.9,
        filesImplicated: ["auth.ts"],
      },
    });
  }

  await t.test("Strips hallucinated targets", async () => {
    // Mock the OpenAI response to return a hallucinated file and a real file
    __setCallWithToolsForTesting(async () => {
      return {
        role: "assistant",
        refusal: null,
        content: JSON.stringify({
          claimId: claim.id,
          checks: [
            {
              type: "test",
              target: "hallucinated_test.ts",
              rationale: "Because I hallucinated it",
            },
            { type: "test", target: "real_test.ts", rationale: "Because it exists" },
          ],
        }),
      } as any;
    });

    const plan = await planVerificationForClaim("pipeline-123", claim.id, workspacePath);

    assert.strictEqual(plan.checks.length, 1);
    assert.strictEqual(plan.checks[0]!.target, "real_test.ts");
  });
});
