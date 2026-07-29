# Worker Deployment Architecture & Hosting Strategy

This document details the production hosting decision, concurrency settings, and deployment procedure for Verdict AI's background BullMQ worker process.

---

## Architectural Decision: Next.js (Vercel) + Dedicated Worker Service (Railway / Render / Docker Host)

### Why Next.js on Vercel Alone Is Insufficient

Vercel is built for stateless, short-lived HTTP serverless functions (max execution duration: 15–60 seconds). Verdict AI's evaluation pipeline requires:

1. **Long-running sandbox execution**: Running test suites inside Docker containers can take minutes.
2. **Persistent event loop listening**: BullMQ workers require an active connection to Redis to pop jobs.
3. **Local Docker daemon access**: The `sandbox-execution` worker invokes `docker run` to execute untrusted code in isolated containers.

Attempting to run BullMQ workers as serverless endpoints causes execution timeouts, lost Redis connections, and broken sandboxing.

### Chosen Production Hosting Model

- **Frontend & Webhook Endpoint**: Deployed on **Vercel** (`app/api/webhooks/github/route.ts`).
- **Background Worker Process**: Deployed on **Railway / Render / Fly.io / Self-hosted EC2 with Docker support**.
- **Redis Broker**: Upstash Redis or Managed Redis (URL provided via `REDIS_URL`).
- **Postgres Database**: Supabase PostgreSQL (URL provided via `DATABASE_URL` / `DIRECT_URL`).

---

## Consolidated Entrypoint & Commands

All 10 pipeline queues are managed by a **single consolidated Node.js process** instead of individual microservices:

```bash
# Start the background worker process
npm run worker
```

Command alias defined in `package.json`:

```json
"scripts": {
  "worker": "tsx src/worker-process/index.ts"
}
```

---

## Per-Queue Concurrency Tuning

Concurrency is tuned per queue based on the resource profile of each stage:

| Queue                   | Concurrency | Rationale                                      |
| ----------------------- | ----------- | ---------------------------------------------- |
| `diff-parsing`          | 10          | Lightweight Git API / diff string parsing      |
| `claim-extraction`      | 5           | LLM API call (Claims Extractor)                |
| `verification-planning` | 5           | LLM API call (Planner Agent)                   |
| `repo-clone`            | 2           | Disk I/O & git clone operations                |
| `sandbox-execution`     | 2           | Heavy CPU/memory Docker container runs         |
| `evidence-collection`   | 10          | Pure deterministic DB query aggregation        |
| `evaluation`            | 5           | LLM API call (Evaluation Engine)               |
| `retry-orchestration`   | 5           | State machine & DB updates                     |
| `codex-fix-invocation`  | 1           | Expensive agent loop + patch application       |
| `scoring`               | 10          | Arithmetic trust score + GitHub Check Run post |

---

## Health Check & Monitoring Endpoint

The worker process runs a lightweight HTTP server on `process.env.PORT || 3001`:

```
GET /health
```

### Response Example:

```json
{
  "status": "healthy",
  "uptime": 124.5,
  "timestamp": "2026-07-27T15:33:30.000Z",
  "activeWorkers": [
    { "queue": "diff-parsing", "concurrency": 10, "running": true },
    { "queue": "sandbox-execution", "concurrency": 2, "running": true },
    ...
  ],
  "memoryUsageMb": {
    "rss": 84,
    "heapUsed": 42
  }
}
```

This endpoint is used by hosting platforms (Railway, Render, Fly.io, Kubernetes) for HTTP liveness probes.

---

## Graceful Shutdown & Signal Handling

When the hosting platform redeploys or stops the container, it sends a `SIGTERM` signal.

The graceful shutdown handler ([`src/worker-process/shutdown.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/worker-process/shutdown.ts)):

1. Calls `worker.close()` on all 10 active BullMQ workers (stops taking new jobs, allows in-flight jobs to complete cleanly).
2. Closes database connection (`prisma.$disconnect()`).
3. Closes Redis connection (`queueRedis.quit()`).
4. Forcefully exits after a 15-second grace period if any worker hangs.

---

## Required Production Secrets Checklist

The worker hosting service must have these environment variables set:

- `DATABASE_URL` & `DIRECT_URL`
- `REDIS_URL`
- `OPENAI_API_KEY` (or `gsk_...` Groq key)
- `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`
- `SANDBOX_IMAGE` & `SANDBOX_TIMEOUT_MS`
- `PORT` (for `/health` endpoint)
