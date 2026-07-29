# Verdict Developer Guide: Extending the Agent Architecture

This guide explains how to extend Verdict's evaluation pipeline past its initial hackathon scope. Verdict's architecture strictly isolates LLM logic from execution state. If you want to add a new AI agent, a new claim category, or a new evidence type, you must follow the established structural pattern.

---

## 1. How to Add a New Agent

Every agent in Verdict (e.g., `claim-extractor`, `verification-planner`, `evaluation-engine`) follows the exact same 4-file pattern inside `src/agents/<agent-name>/`. This pattern separates the pure LLM execution logic from the stateful database/queue worker logic.

To add a new agent (e.g., `security-auditor`), create a new directory `src/agents/security-auditor/` and follow these steps:

### A. Define the Schema (`schema.ts`)

Define exactly what structured JSON you expect the LLM to return using Zod.

```typescript
import { z } from "zod";

export const SecurityAuditResultSchema = z.object({
  vulnerabilities: z.array(
    z.object({
      file: z.string(),
      description: z.string(),
      severity: z.enum(["low", "medium", "high", "critical"]),
    }),
  ),
});

export type SecurityAuditResult = z.infer<typeof SecurityAuditResultSchema>;
```

### B. Build the Prompts (`prompt.ts`)

Define your `SYSTEM_PROMPT` and a pure function to build the user prompt.

```typescript
export const SYSTEM_PROMPT = `You are a security auditor analyzing code diffs...`;

export function buildUserPrompt(diff: string): string {
  return `Analyze the following diff for security flaws:\n\n${diff}`;
}
```

### C. Create the Pure Logic Function (`index.ts`)

Wrap the OpenAI call using our centralized `callStructured` helper. This function must be stateless and should not interact with Prisma or BullMQ.

```typescript
import { callStructured } from "@/src/lib/openai/structured-call";
import { SecurityAuditResultSchema, SecurityAuditResult } from "./schema";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompt";

export interface SecurityAuditorInput {
  parsedDiff: string;
}

export async function runSecurityAudit(input: SecurityAuditorInput): Promise<SecurityAuditResult> {
  const userPrompt = buildUserPrompt(input.parsedDiff);

  return callStructured(
    SecurityAuditResultSchema,
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    {
      agentName: "security-auditor",
      pipelineStage: "security-audit",
      schemaName: "security_audit",
    },
  );
}
```

### D. Wire the Worker (`worker.ts`)

Create a BullMQ worker that handles the database I/O, error retries, and pipeline state transitions.

1. Fetch required context from the DB (e.g., `prisma.pullRequest.findUnique`).
2. Pass it to the pure logic function (`runSecurityAudit`).
3. Update the database with the result.
4. Transition the pipeline state (`transitionPipelineState`).
5. Enqueue the next step.

_Don't forget to register this new queue in `src/lib/queue/queues.ts` and initialize the worker in `src/worker-process/index.ts`._

---

## 2. How to Add a New Claim Category

If you want the `claim-extractor` to look for a new type of claim (e.g., "Performance Improvement" alongside "Bug Fix" and "New Feature"):

1. **Update the Schema**: Modify `ClaimCategory` in `src/agents/claim-extractor/schema.ts` to include your new category enum.
2. **Update the Prompt**: Edit `SYSTEM_PROMPT` in `src/agents/claim-extractor/prompt.ts` to explicitly define the new category and provide an example of what it looks like (e.g., "Categorize as Performance Improvement if the PR claims to reduce latency or memory usage").
3. **Update the DB Model**: If you enforced the category at the database level, ensure `prisma/schema.prisma` is updated to accept the new enum value, and run `npx prisma migrate dev`.

---

## 3. How to Add a New Evidence Type

Verdict currently extracts `TestResult`, `CoverageChange`, and `StaticAnalysis` from the Docker sandbox. To add a new evidence type (e.g., `BundleSize`):

1. **Extend the Executor**: Modify `src/lib/sandbox/executor.ts` to parse the new output type from the Docker execution (e.g., reading a `build-stats.json` file generated in the sandbox).
2. **Update the Evidence Bundle**: Add the new data shape to `EvidenceBundle` in `src/types/evidence-bundle.ts` (e.g., `bundleSize: { previous: number, current: number }`).
3. **Update the Evaluation Engine**:
   - Add the new evidence interface to `src/agents/evaluation-engine/prompt.ts` so the LLM knows how to interpret the new data.
   - Update `src/agents/evaluation-engine/worker.ts` to pass the new parsed evidence into the LLM context when constructing the final evaluation prompt.
