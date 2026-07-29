import { z } from "zod";

export const EvaluationVerdictSchema = z.object({
  claimId: z.string(),
  verdict: z.enum(["confirmed", "contradicted", "unverified"]),
  confidence: z.number().min(0).max(1),
  explanation: z
    .string()
    .describe(
      "Human-legible explanation. Every factual assertion must cite a real reference from the bundle.",
    ),
  evidenceReferences: z
    .array(z.string())
    .describe(
      "List of string identifiers exactly matching those found in the EvidenceBundle (e.g. test names, file paths, lint errors).",
    ),
});

export type EvaluationVerdict = z.infer<typeof EvaluationVerdictSchema>;
