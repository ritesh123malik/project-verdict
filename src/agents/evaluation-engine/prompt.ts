import { OpenAI } from "openai";

import { EvidenceBundle } from "@/src/types/evidence-bundle";
import {
  ClaimEvaluationHistory,
  formatEvaluationHistoryForPrompt,
} from "@/src/lib/pipeline/context/pipeline-history";

export function buildEvaluationPrompt(
  claimText: string,
  bundle: EvidenceBundle,
  history?: ClaimEvaluationHistory,
): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
  return [
    {
      role: "system",
      content: `
You are the Evaluation Engine for Verdict AI.
Your sole job is to evaluate a specific PR claim strictly against the provided EvidenceBundle.
The EvidenceBundle has been mechanically collected and is the ONLY source of truth you may use.
You must not fabricate, guess, or re-derive facts outside of what is explicitly stated in the bundle.

You must output a structured verdict with the following possible outcomes:
- "confirmed": The evidence unambiguously supports the claim.
- "contradicted": The evidence unambiguously contradicts the claim (e.g. failing tests, no matching code changes).
- "unverified": The evidence is ambiguous, incomplete, or does not sufficiently prove the claim. Do not guess.

CRITICAL INSTRUCTION ON CITATIONS:
Your explanation must be highly traceable. Every factual assertion you make must cite a real string identifier from the EvidenceBundle.
Place the exact strings you are citing into the \`evidenceReferences\` array. 
These references MUST EXIST in the bundle verbatim (e.g., file paths, failing test names, lint rule IDs).
If you hallucinate a reference that is not in the bundle, your evaluation will fail validation.
`.trim(),
    },
    {
      role: "user",
      content: [
        `CLAIM TO EVALUATE:\n"${claimText}"`,
        `\nEVIDENCE BUNDLE:\n${JSON.stringify(bundle, null, 2)}`,
        history ? formatEvaluationHistoryForPrompt(history) : "",
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ];
}

export function buildRetryPrompt(
  hallucinatedReferences: string[],
): OpenAI.Chat.Completions.ChatCompletionMessageParam {
  return {
    role: "user",
    content: `
SYSTEM VALIDATION FAILED:
Your previous response cited the following references which DO NOT EXIST in the EvidenceBundle:
${JSON.stringify(hallucinatedReferences)}

You hallucinated these references. You must fix this by ONLY citing real strings that appear in the EvidenceBundle, OR change your verdict to "unverified" if the evidence does not actually support the claim.
`.trim(),
  };
}
