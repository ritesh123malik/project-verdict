import { z } from "zod";

export const VerificationCheckSchema = z.object({
  type: z.enum(["test", "static-analysis", "file-existence", "coverage"]),
  target: z
    .string()
    .describe(
      "The file path or specific command/target to run. This MUST be an exact valid file path in the workspace if targeting a file.",
    ),
  rationale: z
    .string()
    .describe("A human-readable explanation of why this check verifies the claim."),
});

export const VerificationPlanSchema = z.object({
  claimId: z.string(),
  checks: z.array(VerificationCheckSchema),
});

export type VerificationCheck = z.infer<typeof VerificationCheckSchema>;
export type VerificationPlanOutput = z.infer<typeof VerificationPlanSchema>;
