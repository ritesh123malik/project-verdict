import { z } from "zod";

export const ClaimCategorySchema = z.enum([
  "bugfix",
  "feature",
  "test",
  "refactor",
  "performance",
  "other",
]);

export const ClaimSchema = z.object({
  id: z.string().describe("A unique identifier for this claim within the extraction result"),
  text: z
    .string()
    .describe(
      "The explicit, testable claim made in the PR (e.g., 'Fixes null pointer in checkout flow')",
    ),
  category: ClaimCategorySchema,
  filesImplicated: z
    .array(z.string())
    .describe("Paths to files mentioned or clearly implicated by this claim"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("Confidence score (0.0 to 1.0) that this claim is explicitly made and testable"),
});

export const ClaimsExtractionResultSchema = z.object({
  claims: z
    .array(ClaimSchema)
    .describe(
      "List of discrete claims extracted from the PR. May be empty if no clear claims are made.",
    ),
});

export type ClaimCategory = z.infer<typeof ClaimCategorySchema>;
export type ExtractedClaim = z.infer<typeof ClaimSchema>;
export type ClaimsExtractionResult = z.infer<typeof ClaimsExtractionResultSchema>;
