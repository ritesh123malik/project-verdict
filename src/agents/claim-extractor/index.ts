import { ClaimsExtractionResult, ClaimsExtractionResultSchema } from "./schema";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompt";

import { callStructured } from "@/src/lib/openai/structured-call";

export interface ClaimExtractorInput {
  title: string;
  body: string;
  commits: string[];
  parsedDiffSummary: unknown; // Usually `{ path, status, additions, deletions }[]`
}

/**
 * Executes the Claim Extraction agent logic using the shared OpenAI client.
 * This function is pure and stateless; it does not interact with the database.
 */
export async function extractClaims(input: ClaimExtractorInput): Promise<ClaimsExtractionResult> {
  const userPrompt = buildUserPrompt(
    input.title,
    input.body,
    input.commits,
    input.parsedDiffSummary,
  );

  return callStructured(
    ClaimsExtractionResultSchema,
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    {
      agentName: "claim-extractor",
      pipelineStage: "claim-extraction",
      schemaName: "claims_extraction",
    },
  );
}
