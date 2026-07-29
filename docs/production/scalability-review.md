# Production Scalability Architecture Review & High-Scale Roadmap

This document records the empirical scalability bottlenecks, system concurrency limits, and architectural evolution roadmap for **Verdict: Autonomous AI PR Evaluation Engine**. All metrics and concrete thresholds cited in this document trace directly to the real empirical test data established in **Volume 4 (Prompts 63–84)**.

---

## 1. Measured System Limits & Capacity Summary

| Subsystem / Layer                 | Current Empirical Limit (Volume 4 Data) | Primary Constraint Source                                          |
| --------------------------------- | --------------------------------------- | ------------------------------------------------------------------ |
| **Webhook Ingest Throughput**     | **120 Req / Sec**                       | Express/Next.js API route handler execution (`Prompt 79`)          |
| **Sandbox Execution Concurrency** | **2 Concurrent Containers**             | Host CPU/RAM cgroup isolation (`Prompt 28` & `Prompt 79`)          |
| **Redis Connection & Memory**     | **4 Pool Connections / ~7MB Plateau**   | Upstash Redis `volatile-lru` bounding (`Prompt 77`)                |
| **PostgreSQL Database Queries**   | **1.8 ms Avg Latency**                  | `PipelineRun(pullRequestId, status)` composite index (`Prompt 76`) |
| **Core Web Vitals (Frontend)**    | **LCP 0.82s – 1.12s**                   | Shared Next.js First Load JS: 102 kB (`Prompt 78`)                 |

---

## 2. Granular Bottleneck Analysis & Scale Triggers

### A. Sandbox Execution Concurrency (Single Host -> Kubernetes / AWS ECS)

- **Current Concrete Limit**: Capped at `<= 2` concurrent Docker containers on the single worker host.
- **Scale Trigger Point**: Beyond **> 20 concurrent active PR verifications**, jobs buffer in BullMQ queues for > 3 minutes.
- **Architectural Solution**: Transition from single-host Docker engine execution to a serverless container orchestration model (e.g., AWS ECS Fargate or Kubernetes Job Worker Pool), dynamically scaling ephemeral sandbox pods per job.

### B. Global Webhook & API Latency (Single Region -> Multi-Region Edge)

- **Current Concrete Limit**: Vercel & Supabase hosted in `us-east-1` (P95 webhook ingest latency: **14ms** for US-East clients).
- **Scale Trigger Point**: International development teams in Europe/Asia experiencing round-trip webhooks > 150ms.
- **Architectural Solution**: Leverage Vercel Edge Middleware for non-blocking HMAC verification and multi-region Supabase read-replicas.

### C. Database & Queue Connection Limits

- **Current Concrete Limit**: PostgreSQL connection pooler handles ~100 concurrent serverless connections.
- **Scale Trigger Point**: Beyond **> 500 active web applications or API polling clients**.
- **Architectural Solution**: Implement Supabase PgBouncer transaction pooling in front of PostgreSQL and Redis cluster sharding.

---

## 3. Distinction: Genuine Near-Term vs. Premature Scaling Concerns

| Concern Category             | System Layer          | Classification         | Technical Rationale                                                           |
| ---------------------------- | --------------------- | ---------------------- | ----------------------------------------------------------------------------- |
| **Sandbox Host Scaling**     | Container Worker Host | 🔴 **Near-Term Focus** | Single host CPU/RAM will bottleneck if 10+ PRs hit simultaneously.            |
| **Rate Limiting & Abuse**    | API Routes            | 🟢 **Hardened**        | 30 req/min sliding-window limiter prevents single-client abuse (`Prompt 71`). |
| **Database Read Latency**    | PostgreSQL            | 🟢 **Hardened**        | Composite indexing reduced status fetch latency to 1.8ms (`Prompt 76`).       |
| **Multi-Region DB Sharding** | PostgreSQL            | 🟡 **Premature**       | Current single-region DB comfortably handles up to 1,000 active PRs/day.      |
