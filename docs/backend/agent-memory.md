# Agent Memory Architecture: Relational Context vs. Vector Stores

## Architecture Philosophy

In Verdict AI, **Agent Memory** is explicitly implemented as **structured relational context queries** over Postgres (via Prisma), NOT as a generic vector store or embedding-based retrieval subsystem.

This is a deliberate architectural choice based on three principles:

1. **Precision & Ground Truth**: Every piece of prior context in Verdict (claims, verdicts, retry attempts, fix requests, diffs) is already strictly typed and relationally linked to a `PipelineRun` and `Claim`. Vector search introduces non-deterministic distance thresholds and retrieval noise where exact relational lookups guarantee 100% relevant context.
2. **Context Window Efficiency**: Generic vector stores dump chunks of unparsed history into the prompt. Purpose-built SQL/Prisma queries (`getRetryContext`, `getClaimEvaluationHistory`) select and format only the exact fields an agent requires for its specific task.
3. **Auditability & Reproducibility**: Given identical database state, the prompt context fed to an agent is 100% deterministic.

## Memory Components

### 1. Retry Context (`src/lib/pipeline/context/retry-context.ts`)

- **Consumer**: Retry Agent (`src/agents/retry-agent`)
- **Query Scope**: `RetryAttempt` + `CodexFixAttempt` records for a single `claimId`, ordered by `roundNumber asc`.
- **Purpose**: Gives the Retry Agent awareness of prior fix attempts, preventing it from requesting the exact same scope or fix strategy that already failed in a previous round.
- **Isolation**: Strictly scoped by `claimId`. Claims within the same PR never see each other's retry history.

### 2. Claim Evaluation History (`src/lib/pipeline/context/pipeline-history.ts`)

- **Consumer**: Evaluation Engine (`src/agents/evaluation-engine`)
- **Query Scope**: Prior `Verdict` records for a single `claimId`.
- **Purpose**: Informs the Evaluation Engine when it is evaluating a post-retry re-verification run versus a first-pass evaluation, helping it contextualize changes in test/coverage evidence.
- **Isolation**: Strictly scoped by `claimId`.

## Safety & Isolation Guarantees

- **Cross-Claim Isolation**: Queries explicitly filter by `claimId`. Claim A's memory will never pollute Claim B's memory.
- **Cross-PR Isolation**: `claimId` belongs to a single PR.
- **Graceful Degradation**: All context assembly functions (`getRetryContext`, `getClaimEvaluationHistory`) catch all DB errors and return empty/null context objects `{ hasContext: false }` or `{ isPostRetry: false }`. Memory is an enhancement to agent diagnostic quality, **never a blocking dependency**. If the DB read fails, the agent simply executes in first-pass mode.
