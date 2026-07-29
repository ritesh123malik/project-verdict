import * as fs from "fs";
import * as path from "path";

import { VERIFICATION_PLANNER_SYSTEM_PROMPT } from "./prompt";
import { VerificationPlanSchema, VerificationPlanOutput } from "./schema";

import { callWithTools } from "@/src/lib/openai/tool-call";
import { prisma } from "@/src/lib/db/client";
import { logger } from "@/src/lib/logger";

export async function planVerificationForClaim(
  pipelineRunId: string,
  claimId: string,
  workspacePath: string,
): Promise<VerificationPlanOutput> {
  const claim = await prisma.claim.findUniqueOrThrow({ where: { id: claimId } });

  const userPrompt = `
Claim Category: ${claim.category}
Claim Text: <UNTRUSTED_CONTENT>${claim.text}</UNTRUSTED_CONTENT>
Implicated Files: ${JSON.stringify(claim.filesImplicated)}

Please use your tools to inspect the workspace and formulate a VerificationPlan.
When you are finished, output your final plan strictly as valid JSON matching this schema:
{
  "claimId": "${claimId}",
  "checks": [
    { "type": "test|static-analysis|file-existence|coverage", "target": "string", "rationale": "string" }
  ]
}
`;

  // __setCallWithToolsForTesting might intercept this in tests
  const response = await callWithTools(
    [
      { role: "system", content: VERIFICATION_PLANNER_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    ["list_files", "read_file", "list_tests"],
    { agentName: "verification-planner", pipelineStage: "planning", pipelineRunId },
  );

  const planText = response.content || "{}";
  let plan: VerificationPlanOutput;
  try {
    const json = JSON.parse(planText);
    plan = VerificationPlanSchema.parse(json);
  } catch (e) {
    logger.error("verification-planner", "Failed to parse VerificationPlan JSON", { planText });
    plan = { claimId, checks: [] };
  }

  // Validate hallucinated targets
  const validatedChecks = plan.checks.filter((check) => {
    // We only strictly validate file paths if the check targets a file in the workspace
    // Tests or file existence should target actual files.
    if (
      check.type === "test" ||
      check.type === "static-analysis" ||
      check.type === "file-existence"
    ) {
      const targetPath = path.resolve(workspacePath, check.target);

      // Prevent traversal attacks
      if (!targetPath.startsWith(path.resolve(workspacePath))) {
        logger.warn(
          "verification-planner",
          `Stripped check with path traversal attempt: ${check.target}`,
          { claimId },
        );
        return false;
      }

      if (!fs.existsSync(targetPath)) {
        logger.warn(
          "verification-planner",
          `Stripped check targeting non-existent file: ${check.target}`,
          { claimId },
        );
        return false;
      }
    }
    return true;
  });

  return {
    claimId: plan.claimId,
    checks: validatedChecks,
  };
}
