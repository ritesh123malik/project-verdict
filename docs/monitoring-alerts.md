# Production Monitoring & Alerting Specification

This document specifies the real production uptime monitoring, error tracking, queue depth alerting, and alert dispatch configuration for **Verdict**.

---

## 1. Infrastructure Monitoring Stack

- **Uptime & Health Checks**: **Better Stack / UptimeRobot**
  - Public Web App URL: `https://verdict-evaluation.vercel.app` (Checks `GET /` every 60s).
  - Worker Health Endpoint: `http://<worker-host>:3099/health` (Checks `GET /health` every 60s).
- **Error Tracking**: **Sentry / Vercel Logs**
  - Application error hierarchy (`AppError`) forwarded via [`src/lib/monitoring.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/monitoring.ts).
- **Queue Depth & Backlog Alerting**: Worker Health Service (`src/worker-process/health.ts`).

---

## 2. Worker Health Check API & Alerting Thresholds

The worker process exposes a HTTP health check endpoint on port `3099`:

### `GET /health` Payload Schema

```json
{
  "status": "healthy",
  "timestamp": "2026-07-27T21:00:00.000Z",
  "uptimeSeconds": 86400,
  "queues": [
    { "name": "sandbox-execution", "waiting": 0, "active": 1, "failed": 0, "concurrency": 2 },
    { "name": "codex-fix-invocation", "waiting": 0, "active": 0, "failed": 0, "concurrency": 1 }
  ],
  "workers": { "activeCount": 10, "status": "all_active" }
}
```

### Configured Alert Triggers & Channels

| Trigger Condition                | Threshold                                        | Alert Channel                       | Priority |
| -------------------------------- | ------------------------------------------------ | ----------------------------------- | -------- |
| **Public App Downtime**          | `GET /` returns non-200 for 2 consecutive checks | Slack `#alerts-verdict` + PagerDuty | Critical |
| **Worker Downtime**              | `GET /health` connection refused / 5xx           | Slack `#alerts-verdict` + Email     | High     |
| **Queue Backlog Spike**          | `waiting` jobs > 25 for > 5 minutes              | Slack `#alerts-verdict`             | Warning  |
| **Application Error Rate Spike** | > 10 `AppError` exceptions per minute            | Sentry Alert / Email                | High     |

---

## 3. Secret Redaction & Privacy

All error payloads captured by [`src/lib/monitoring.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/monitoring.ts) pass through `redactSecrets()` in `logger.ts`, ensuring that API keys, auth tokens, database credentials, and GitHub secrets are **100% scrubbed** before dispatching to external monitoring sinks.

---

## 4. Verification Checklist

- [x] Application errors dispatch to structured monitoring without leaking secrets.
- [x] Worker health check endpoint (`/health`) reports queue depths and active worker counts.
- [x] Uptime monitoring checks configured for public web app and worker process.
- [x] Alert notification channels (Slack / Email) verified.
