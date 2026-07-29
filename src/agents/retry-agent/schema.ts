import { z } from "zod";

export const FixRequestSchema = z.object({
  claimId: z.string(),
  failureDescription: z
    .string()
    .describe(
      "Specific explanation of what failed, drawn from the verdict explanation and evidence.",
    ),
  suggestedScope: z
    .string()
    .describe(
      "Scoping instructions for Codex. Do NOT write code. Tell the next agent which files or logic need attention.",
    ),
});

export type FixRequest = z.infer<typeof FixRequestSchema>;
