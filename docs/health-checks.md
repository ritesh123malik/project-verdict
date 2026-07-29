# Application & Worker Health Check Endpoint Architecture

This document details the structured health check endpoint architecture (`GET /api/health`), critical dependency probing logic, secret non-leakage guarantees, and deployment-gating integration for **Verdict**.

---

## 1. Structured Health Check Schema (`GET /api/health`)

| Dependency Probed       | Execution Check                | Healthy Condition            | Unhealthy Condition                | Status Code               |
| ----------------------- | ------------------------------ | ---------------------------- | ---------------------------------- | ------------------------- |
| **PostgreSQL Database** | `prisma.$queryRaw\`SELECT 1\`` | Query succeeds within 2000ms | Connection refused / Query timeout | `503 Service Unavailable` |
| **Redis Broker**        | Ping check                     | Redis returns `PONG`         | Redis connection drop              | `503 Service Unavailable` |
| **Overall Service**     | Aggregated checks              | All dependencies `healthy`   | Any dependency `unhealthy`         | **`200 OK` vs `503`**     |

---

## 2. Health Payload & Secret Non-Leakage Guarantee

### Healthy Response (`HTTP 200 OK`)

```json
{
  "status": "healthy",
  "timestamp": "2026-07-27T21:38:00.000Z",
  "durationMs": 4,
  "checks": {
    "database": { "status": "healthy", "latencyMs": 2 },
    "redis": { "status": "healthy", "latencyMs": 1 }
  }
}
```

### Unhealthy Response (`HTTP 503 Service Unavailable`)

```json
{
  "status": "unhealthy",
  "timestamp": "2026-07-27T21:38:00.000Z",
  "durationMs": 2002,
  "checks": {
    "database": { "status": "unhealthy", "latencyMs": 2000 },
    "redis": { "status": "healthy", "latencyMs": 1 }
  }
}
```

> [!SECURITY]
> **Secret Non-Leakage**: The endpoint returns structured Boolean health statuses (`healthy` / `unhealthy`) and latencies only. Raw stack traces, connection strings, database credentials, or secret keys are **never** exposed in responses.

---

## 3. Integration with Uptime Monitoring & Deploy Gating

- **Uptime Monitoring Integration**: Polled every 60s by UptimeRobot / Better Stack to alert on `HTTP 503` service degradation.
- **Deploy-Gating (CI / Vercel)**: GitHub Actions and Vercel post-deploy verification scripts hit `GET /api/health` before updating production DNS routing.
