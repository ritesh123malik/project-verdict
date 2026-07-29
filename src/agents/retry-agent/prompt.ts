import { OpenAI } from "openai";
import { Verdict } from "@prisma/client";

import { EvidenceBundle } from "@/src/types/evidence-bundle";
import {
  RetryContext,
  formatRetryContextForPrompt,
} from "@/src/lib/pipeline/context/retry-context";

export function buildFixRequestPrompt(
  claimText: string,
  verdict: Pick<Verdict, "explanation" | "evidenceReferences" | "verdict">,
  bundle: EvidenceBundle,
  priorContext?: RetryContext,
): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
  return [
    {
      role: "system",
      content: `
You are the Retry Agent for Verdict AI.
A pull request claim has failed verification. It was evaluated as "${verdict.verdict}".
Your task is to generate a structured FixRequest to be handed to a downstream code-generation agent (Codex).

CRITICAL INSTRUCTION ON SCOPE:
- You must NOT write code yourself.
- Your job is strictly diagnostic and instructional.
- Describe EXACTLY what failed based on the provided Verdict and EvidenceBundle.
- Provide a clear, narrow scope telling the next agent where to look and what needs fixing.
`.trim(),
    },
    {
      role: "user",
      content: [
        `CLAIM:\n"${claimText}"`,
        `\nVERDICT EXPLANATION:\n${verdict.explanation}`,
        `\nEVIDENCE REFERENCES CITED:\n${JSON.stringify(verdict.evidenceReferences)}`,
        `\nFULL EVIDENCE BUNDLE:\n${JSON.stringify(bundle, null, 2)}`,
        priorContext ? formatRetryContextForPrompt(priorContext) : "",
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ];
}
