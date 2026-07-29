import { Verdict } from "@prisma/client";

import { FixRequest, FixRequestSchema } from "./schema";
import { buildFixRequestPrompt } from "./prompt";

import { EvidenceBundle } from "@/src/types/evidence-bundle";
import { callStructured } from "@/src/lib/openai/structured-call";
import { getRetryContext } from "@/src/lib/pipeline/context/retry-context";

export async function generateFixRequest(
  claimId: string,
  claimText: string,
  verdict: Pick<Verdict, "explanation" | "evidenceReferences" | "verdict">,
  bundle: EvidenceBundle,
): Promise<FixRequest> {
  const meta = {
    agentName: "retry-agent",
    pipelineStage: "retrying",
    schemaName: "FixRequest",
  };

  // Assemble prior retry context so the agent avoids repeating the same fix
  const priorContext = await getRetryContext(claimId);

  const messages = buildFixRequestPrompt(claimText, verdict, bundle, priorContext);
  const fixRequest = await callStructured(FixRequestSchema, messages, meta);

  // Ensure the claimId is exactly what was requested, not hallucinated
  fixRequest.claimId = claimId;

  return fixRequest;
}
