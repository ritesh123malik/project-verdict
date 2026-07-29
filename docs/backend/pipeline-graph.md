# Verdict Pipeline Graph

The core orchestration of Verdict relies entirely on BullMQ and Redis for managing the flow of tasks from Github Webhooks to final Trust Scores. This ensures observability, durability, and configurable retries.

## The Queue Transitions

Below is the strict linear flow of standard pipeline execution.

```mermaid
graph TD
    A[Webhook Delivery] -->|pr-ingestion| B[PR Ingestion Worker]
    B -->|diff-parsing| C[Diff Parsing Worker]
    C -->|claim-extraction| D[Claim Extraction Worker]
    D -->|repo-clone| E[Repo Clone Worker]
    E -->|verification-planning| F[Verification Planning Worker]
    F -->|sandbox-execution| G[Sandbox Execution Worker]
    G -->|evidence-collection| H[Evidence Collection Worker]
    H -->|evaluation| I[Evaluation Worker]
    I -->|retry-orchestration| J[Retry Orchestration Worker]
```

### 1. `pr-ingestion`

- **Trigger**: GitHub Webhook (POST `/api/webhooks/github`)
- **Action**: Fetches full PR metadata (title, body).
- **Retries**: 5 attempts, Exponential (1000ms delay) - _GitHub API hits can trigger transient rate limits._

### 2. `diff-parsing`

- **Trigger**: Produced by `pr-ingestion` success.
- **Action**: Fetches standard unified diffs from GitHub API and structures them.
- **Retries**: 3 attempts, Exponential (1000ms delay).

### 3. `claim-extraction`

- **Trigger**: Produced by `diff-parsing` success.
- **Action**: OpenAI agent analyzes diffs and produces claims.
- **Retries**: 3 attempts, Exponential (2000ms delay) - _LLM endpoints are flaky._

### 4. `repo-clone`

- **Trigger**: Produced by `claim-extraction` success.
- **Action**: Performs a shallow git clone of the PR's repository to an ephemeral local workspace.
- **Retries**: 3 attempts, Exponential (2000ms delay).

### 5. `verification-planning`

- **Trigger**: Produced by `repo-clone` success.
- **Action**: LLM uses read-only tools to inspect the codebase and plans explicit verification checks.
- **Retries**: 3 attempts, Exponential (2000ms delay).

### 6. `sandbox-execution`

- **Trigger**: Produced by `verification-planning` success. (Note: May fan-out to multiple execution jobs depending on the planned checks).
- **Action**: Orchestrates an isolated `--network none` Docker container to run the checks and parse outcomes.
- **Retries**: 2 attempts, Fixed (5000ms delay) - _Docker daemon transient failures are fixed delays, execution failures (exit 1) are never retried natively by BullMQ, they are passed downstream as evidence._

### 7. `evidence-collection`

- **Trigger**: Produced by `sandbox-execution` success (meaning the execution _completed_, whether it passed or failed).
- **Action**: Summarizes execution outputs for LLM ingestion.
- **Retries**: 2 attempts, Exponential (1000ms delay).

### 8. `evaluation`

- **Trigger**: Produced by `evidence-collection` success.
- **Action**: LLM agent scores the evidence against the claims.
- **Retries**: 3 attempts, Exponential (2000ms delay).

### 9. `retry-orchestration`

- **Trigger**: Produced by `evaluation` success.
- **Action**: Decides if further loops/attempts are required, or finalizes the TrustScore.
- **Retries**: 2 attempts.

## Failure Visibility and Recovery

### Dead-Letter Queue

All queues configure `removeOnFail: false`. This ensures that if a job exhausts its retries, its data and stack trace remain stubbornly in Redis.

### Stalled Jobs

BullMQ manages stalled-job recovery natively. If a worker process OOMs or crashes abruptly mid-job, BullMQ's active connection lock expires and the job is cleanly re-added to the active queue.
