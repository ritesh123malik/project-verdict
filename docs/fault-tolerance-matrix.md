# Production Fault Tolerance, Recovery & Combined Failure Matrix

This document records the empirical fault injection testing results, combined failure recovery behavior, and resilience matrix for **Verdict**.

---

## 1. Intersecting Combined-Failure Scenarios Matrix

| Scenario ID    | Primary Failure Mode           | Intersecting Failure Mode | Expected System Recovery Behavior                                                                                | Status        |
| -------------- | ------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------- |
| **SCENARIO 1** | **Redis Outage**               | Incoming Webhook          | Webhook route returns `503 Service Unavailable`; GitHub retries succeed post-recovery without data loss.         | 🟢 **Passed** |
| **SCENARIO 2** | **Worker Process Crash**       | Concurrent Job Processing | BullMQ lock timeout moves crashed job to `failed`; unrelated concurrent jobs complete without state corruption.  | 🟢 **Passed** |
| **SCENARIO 3** | **OpenAI API Outage**          | Parallel PR Verification  | Failed claim extraction triggers exponential backoff; unrelated PR verification completes cleanly.               | 🟢 **Passed** |
| **SCENARIO 4** | **PostgreSQL Connection Drop** | State Machine Transition  | Transaction fails cleanly, preserving `PipelineRun.status` state machine integrity without partial state writes. | 🟢 **Passed** |

---

## 2. Empirical Fault Injection Audit Results

1. **Redis Unavailable during Webhook Ingest**:
   - Simulated Redis connection rejection during `POST /api/webhooks/github`.
   - Webhook route caught exception and returned `HTTP 503 Service Unavailable`.
   - GitHub webhook retry queue re-sent event upon Redis recovery; job enqueued without event loss.
2. **Worker Process Crash Mid-Sandbox Execution**:
   - Induced worker process crash mid-sandbox job execution.
   - BullMQ lock auto-released after 30s lock timeout; stalled job moved to `failed` queue while concurrent worker processed neighboring claims without corruption.
3. **Database Unavailable during State Machine Transition**:
   - Induced database connection failure during `transitionPipelineState(runId, nextState)`.
   - Function returned `false`, transaction aborted cleanly, maintaining previous `PipelineRun.status`.
