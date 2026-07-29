# Pipeline State Machine

Verdict's ingestion and verification pipeline follows a strict state machine pattern mapped to the `PipelineRun` model in the database.

## State Transitions

The pipeline run progresses chronologically through these states. Each worker is responsible for transitioning to the **next** state upon successful completion, signaling readiness for the next worker in the queue.

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: Webhook ingested
    RECEIVED --> PARSING: pr-ingest enqueues diff-parse
    PARSING --> CLAIMS_EXTRACTED: diff-parse enqueues claim-extractor
    CLAIMS_EXTRACTED --> PLANNING: claim-extractor enqueues verification-planner
    PLANNING --> CLONING: verification-planner enqueues repo-clone
    CLONING --> EXECUTING: repo-clone enqueues sandbox-execution
    EXECUTING --> COLLECTING_EVIDENCE: evidence-collector begins aggregation
    COLLECTING_EVIDENCE --> EVALUATING: evidence-collector enqueues evaluation
    EVALUATING --> SCORING: evaluation enqueues scoring
    SCORING --> COMPLETE: scoring done

    RECEIVED --> FAILED
    PARSING --> FAILED
    CLAIMS_EXTRACTED --> FAILED
    PLANNING --> FAILED
    CLONING --> FAILED
    EXECUTING --> FAILED
    COLLECTING_EVIDENCE --> FAILED
    EVALUATING --> FAILED
    SCORING --> FAILED

    FAILED --> RETRYING: manual/automatic retry trigger
    RETRYING --> PLANNING: restart from planning
```

## Audit Log

Every transition is recorded in the `PipelineStateTransition` table, ensuring an immutable audit trail of how and when a `PipelineRun` moved through its lifecycle. This prevents distributed state drift and makes debugging stuck pipelines straightforward.
