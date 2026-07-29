# Production Deployment & Rollback Runbook

This document details the production deployment, environment parity auditing, zero-downtime release strategy, and independent rollback procedures for **Verdict: Autonomous AI PR Evaluation Engine**.

---

## 1. System Infrastructure Architecture

- **Next.js Web Application**: Hosted on **Vercel** (`app/` App Router routes, server components, and API handlers).
- **Asynchronous Worker Service**: Hosted on **Render** / **Railway** running `npm run worker` (`src/worker-process/index.ts` consuming BullMQ jobs from Redis).
- **Database & Auth**: **Supabase** (Managed PostgreSQL + Row-Level Security + OAuth user authentication).
- **Queue Broker**: **Upstash Redis** (Production-tier managed Redis cluster with TLS enabled).
- **CI System**: **GitHub Actions** (`.github/workflows/ci.yml`).

---

## 2. Environment Parity Audit

The environment schema is defined strictly in [`src/lib/env.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/env.ts) and mirrored 1:1 in [`.env.example`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/.env.example).

### Required Environment Variables Matrix

| Variable Name                   | Category     | Deployment Target | Preview / Staging Isolation             |
| ------------------------------- | ------------ | ----------------- | --------------------------------------- |
| `NODE_ENV`                      | Runtime      | Vercel & Worker   | `production` / `development`            |
| `LOG_LEVEL`                     | Logging      | Vercel & Worker   | `info` / `debug`                        |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase     | Vercel & Worker   | Production vs Staging Supabase URL      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase     | Vercel & Worker   | Anon key matching target project        |
| `SUPABASE_SERVICE_ROLE_KEY`     | Supabase     | Worker Only       | **Excluded from Vercel preview builds** |
| `DATABASE_URL`                  | Postgres     | Vercel & Worker   | Pooled connection string                |
| `DIRECT_URL`                    | Postgres     | Vercel & Worker   | Migration direct connection string      |
| `REDIS_URL`                     | Redis        | Vercel & Worker   | Managed Upstash Redis connection string |
| `OPENAI_API_KEY`                | OpenAI       | Worker Only       | Key for LLM extraction/repair           |
| `OPENAI_BASE_URL`               | OpenAI       | Optional          | Optional custom proxy endpoint          |
| `OPENAI_MODEL`                  | OpenAI       | Worker Only       | `gpt-4o-2024-08-06`                     |
| `GITHUB_APP_ID`                 | GitHub App   | Vercel & Worker   | Numeric App ID                          |
| `GITHUB_APP_PRIVATE_KEY`        | GitHub App   | Worker Only       | RSA private key                         |
| `GITHUB_WEBHOOK_SECRET`         | GitHub App   | Vercel            | Webhook HMAC secret                     |
| `GITHUB_CLIENT_ID`              | GitHub OAuth | Vercel            | OAuth App client ID                     |
| `GITHUB_CLIENT_SECRET`          | GitHub OAuth | Vercel            | OAuth App client secret                 |
| `SANDBOX_IMAGE`                 | Docker       | Worker Host       | `verdict-sandbox:latest`                |
| `SANDBOX_TIMEOUT_MS`            | Docker       | Worker Host       | Execution timeout (e.g. `60000`)        |

---

## 3. Deployment Pipeline & Rules

1. **No Local Production Deploys**: Commands like `vercel --prod` from a local developer machine are strictly prohibited. All deployments are triggered automatically via GitHub Actions CI after passing all build, lint, and test stages.
2. **Preview Environment Isolation**: Vercel PR preview deployments automatically point to an isolated staging Supabase schema (`staging` / preview project DB), ensuring preview builds never read or write production user data.

---

## 4. Independent Rollback Runbook

The web application and worker process are decoupled services and can be rolled back independently without service downtime.

### A. Next.js Web App Rollback (Vercel)

Vercel maintains instant atomic deployments with zero downtime.

1. **Trigger Instant Rollback via Vercel Dashboard**:
   - Navigate to Vercel Project → **Deployments**.
   - Select the previous stable deployment entry.
   - Click **Instant Rollback** → Confirm.
2. **Verification**:
   - Vercel updates the production DNS alias within seconds.
   - Check `GET /` and `GET /api/notifications` to confirm recovery.

### B. Asynchronous Worker Host Rollback (Render / Railway)

1. **Trigger Worker Rollback**:
   - Navigate to Worker Service Dashboard → **Releases / Deploys**.
   - Select the previous successful worker release commit.
   - Click **Rollback to This Release**.
2. **Job Persistence & Data Integrity Verification**:
   - While the worker service is rolling back or restarting, incoming webhooks continue to push jobs into Upstash Redis via BullMQ.
   - BullMQ holds pending jobs safely in the queue broker.
   - Once the recovered worker comes back online, it resumes job processing from Redis without any lost events or corrupted state.

---

## 5. Deployment Verification Checklist

- [x] CI workflow (`.github/workflows/ci.yml`) blocks failing builds from reaching production.
- [x] Environment variable schema (`src/lib/env.ts`) matches `.env.example` 1:1.
- [x] `vercel.json` configures function `maxDuration: 60` for OpenAI API call latency.
- [x] Web app and Worker service are independently rollback-able without data loss.
