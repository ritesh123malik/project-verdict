# Telemetry & Observability Architecture

This document details Verdict AI's backend telemetry aggregation layer, pricing models, query patterns, and API specifications.

---

## Architectural Philosophy: In-Database Aggregations vs. Analytics Warehouse

Verdict AI relies on **direct Postgres query aggregations** over indexed tables rather than an external OLAP warehouse (e.g., ClickHouse or Snowflake) or complex ETL pipelines.

### Rationale:

1. **Low Operational Overhead**: For hackathon and production PR evaluation scale, Postgres indexes (`@@index([pipelineRunId])`, `@@index([agentName])`, `@@index([createdAt])`) deliver sub-10ms query performance.
2. **Real-time Availability**: Telemetry data is instantly queryable by the dashboard without waiting for batch ETL sync jobs.
3. **Graceful Degradation**: Incomplete or in-flight pipeline runs return partial reports marked with `isPartial: true` rather than throwing errors.

---

## Headline Metrics

### 1. Pipeline Token Cost (`calculatePipelineCost`)

- **Source**: `AgentCall` records.
- **Computation**: Sums `promptTokens` and `completionTokens` multiplied by model pricing per 1M tokens.
- **Supported Pricing Models**:
  - `gpt-4o-2024-08-06` / `gpt-4o`: $2.50 / 1M input, $10.00 / 1M output
  - `gpt-4o-mini`: $0.15 / 1M input, $0.60 / 1M output
  - `llama-3.3-70b-versatile`: $0.59 / 1M input, $0.79 / 1M output
  - `llama-3.1-8b-instant`: $0.05 / 1M input, $0.08 / 1M output

### 2. Stage Timing (`getStageTiming`)

- **Source**: `PipelineStateTransition` records.
- **Computation**: Calculates `endedAt - startedAt` timestamp deltas between consecutive state transitions for a single `PipelineRun`.

### 3. Retry Effectiveness Rate (`getRetryEffectiveness`)

- **Source**: `Claim`, `RetryAttempt`, and `Verdict` records.
- **Formula**:
  $$\text{Retry Effectiveness Rate} = \left( \frac{\text{Successful Fixes (Retried Claims with Confirmed Verdict)}}{\text{Total Claims with } \ge 1 \text{ Retry Attempt}} \right) \times 100$$
- **Pitch/Demo Value**: Provides the key headline metric demonstrating autonomous self-correction capability ("X% of the time, Codex successfully fixed the code when given structured verdict feedback").

---

## API Endpoints

### 1. Pipeline Cost Breakdown

`GET /api/telemetry/pipeline-cost?pipelineRunId=clx...`

```json
{
  "pipelineRunId": "run-123",
  "totalPromptTokens": 4500,
  "totalCompletionTokens": 650,
  "totalCostUsd": 0.01775,
  "agentBreakdown": [
    {
      "agentName": "claim-extractor",
      "model": "gpt-4o-2024-08-06",
      "promptTokens": 1200,
      "completionTokens": 150,
      "costUsd": 0.0045,
      "callsCount": 1
    }
  ],
  "isPartial": false
}
```

### 2. Stage Timing Breakdown

`GET /api/telemetry/stage-timing?pipelineRunId=clx...`

```json
{
  "pipelineRunId": "run-123",
  "stages": [
    {
      "stage": "parsing",
      "startedAt": "2026-07-27T15:00:00.000Z",
      "endedAt": "2026-07-27T15:00:02.000Z",
      "durationMs": 2000
    }
  ],
  "totalDurationMs": 2000,
  "isPartial": false
}
```

### 3. Retry Effectiveness Rate

`GET /api/telemetry/retry-effectiveness`

```json
{
  "totalClaimsWithRetry": 3,
  "successfulFixes": 2,
  "retryEffectivenessRate": 66.67,
  "breakdownByCategory": [
    {
      "category": "bugfix",
      "totalClaims": 2,
      "successfulFixes": 2,
      "effectivenessRate": 100
    }
  ]
}
```
