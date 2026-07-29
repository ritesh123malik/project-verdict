import { EvaluationVerdict, EvaluationVerdictSchema } from "./schema";
import { buildEvaluationPrompt, buildRetryPrompt } from "./prompt";
import { validateReferences } from "./reference-validator";

import { EvidenceBundle } from "@/src/types/evidence-bundle";
import { callStructured } from "@/src/lib/openai/structured-call";
import { logger } from "@/src/lib/logger";
import { getClaimEvaluationHistory } from "@/src/lib/pipeline/context/pipeline-history";

/**
 * Executes the Evaluation Engine logic for a single claim and its bundle.
 * Enforces citation integrity via a bounded retry loop.
 */
export async function evaluateClaimWithRetry(
  claimId: string,
  claimText: string,
  bundle: EvidenceBundle,
): Promise<EvaluationVerdict> {
  const meta = {
    agentName: "evaluation-engine",
    pipelineStage: "evaluating",
    schemaName: "EvaluationVerdict",
  };

  // Assemble prior evaluation history for post-retry awareness
  const history = await getClaimEvaluationHistory(claimId);

  let messages = buildEvaluationPrompt(claimText, bundle, history);

  let verdict = await callStructured(EvaluationVerdictSchema, messages, meta);
  let invalidReferences = validateReferences(verdict, bundle);

  if (invalidReferences.length === 0) {
    return verdict;
  }

  // 1 Retry Allowed
  logger.info(
    "evaluation-engine",
    `Retrying evaluation due to hallucinated citations for claim ${claimId}`,
  );

  // Append the assistant's previous invalid answer
  messages.push({
    role: "assistant",
    content: JSON.stringify(verdict),
  });

  // Append the corrective prompt
  messages.push(buildRetryPrompt(invalidReferences));

  verdict = await callStructured(EvaluationVerdictSchema, messages, meta);
  invalidReferences = validateReferences(verdict, bundle);

  if (invalidReferences.length === 0) {
    return verdict;
  }

  // Hard failure - fallback to unverified rather than persisting fabricated evidence
  logger.error(
    "evaluation-engine",
    `Hallucination persists after retry for claim ${claimId}. Falling back to unverified.`,
  );

  return {
    claimId,
    verdict: "unverified",
    confidence: 0,
    explanation:
      "System failure: Evaluation engine failed to cite verifiable evidence references. Marked as unverified to prevent hallucination persistence.",
    evidenceReferences: [],
  };
}
