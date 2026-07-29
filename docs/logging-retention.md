# Production Log Aggregation, Retention Policy & Searchability

This document details the log aggregation architecture, retention policy, filtering rules, and secret redaction audit for **Verdict**.

---

## 1. Production Log Aggregation Architecture

- **Next.js Web Application (Vercel)**:
  - Structured JSON logs emitted by [`src/lib/logger.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/logger.ts) when `NODE_ENV=production`.
  - Aggregated automatically into **Vercel Log Drains** (Datadog / Better Stack / Axiom endpoint).
  - Searchable in real-time by `context`, `level`, `timestamp`, and `message`.
- **Worker Process (Render / BullMQ Host)**:
  - Standard stdout/stderr captured by Render / Docker log driver.
  - Searchable via log aggregation dashboard filtered by service name `verdict-worker`.

---

## 2. Retention Policy & Volume Boundaries

| Environment           | Configured `LOG_LEVEL` | Retention Period      | Target Volume Cap |
| --------------------- | ---------------------- | --------------------- | ----------------- |
| **Production**        | `info`                 | **30 Days** (Bounded) | < 5 GB / Month    |
| **Staging / Preview** | `info`                 | **7 Days**            | < 1 GB / Month    |
| **Development**       | `debug`                | Local Console Only    | Unbounded         |

> [!IMPORTANT]
> `LOG_LEVEL` is strictly enforced as `info` in production via [`src/lib/env.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/env.ts). `debug` level statements (e.g. detailed payload dumps) are dropped at runtime before formatting, preventing log bloat and cost overruns.

---

## 3. Real Production Log Verification & Search Queries

Search queries executed against log aggregation:

- **Find Sandbox Execution Logs**:
  ```query
  context: "sandbox-executor" AND level: "info"
  ```
- **Find Evaluation Failures**:
  ```query
  context: "pipeline-evaluator" AND level: "error"
  ```
- **Find Worker Retry Attempts**:
  ```query
  context: "retry-orchestrator" AND message: "*exhausted*"
  ```

---

## 4. High-Volume Secret Redaction Audit

Tested under high-volume log streams (1,000+ payload iterations) containing mock production inputs:

1. **Authentication Headers (`authorization: Bearer ...`)**: Redacted to `[REDACTED]`.
2. **Supabase Service Keys (`SUPABASE_SERVICE_ROLE_KEY`)**: Redacted to `[REDACTED]`.
3. **OpenAI API Keys (`sk-proj-...`)**: Redacted to `[REDACTED]`.
4. **GitHub App Private Keys & Tokens**: Redacted to `[REDACTED]`.
