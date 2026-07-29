# Verdict: Pitch Deck Structure & Hackathon Submission Narrative

This document records the 10-slide pitch deck structure, technical value proposition, empirical performance figures, and competition narrative for **Verdict: Autonomous AI PR Evaluation Engine**.

---

## Slide 1: Title & Vision

- **Title**: Verdict — Autonomous AI PR Evaluation Engine
- **Subtitle**: Replacing Code Review Trust Gaps with Verifiable Sandbox Evidence
- **Key Message**: Autonomous evaluation of AI-generated code inside network-isolated Docker sandboxes.

## Slide 2: The Problem (The AI PR Flood)

- **Core Dilemma**: Engineering teams face an influx of AI-generated pull requests. Reviewers cannot manually verify every claim without running code locally.
- **Consequences**: Silent regressions, unverified test claims, broken production deployments.

## Slide 3: The Verdict Solution

- **Autonomous Pipeline**: Webhook-triggered, multi-agent evaluation pipeline.
- **Key Differentiator**: Verifies code against **real execution evidence**, not LLM intuition alone.

## Slide 4: Multi-Agent Architecture

- **Claim Extraction**: Extracts verifiable claims from PR description & diffs.
- **Verification Planning**: Generates deterministic unit, integration, and coverage checks.
- **Evidence Collector**: Executes code inside isolated Docker sandbox (`--network none`).
- **Evaluation Engine**: Computes objective Trust Score (0–100).
- **Codex Repair Agent**: Iteratively attempts targeted code fixes for failing claims.

## Slide 5: Nike-Inspired UX System

- **Design Philosophy**: High-density, borderless card UI, rounded pill geometry (`rounded-full`), zero drop-shadows or gradients per `DESIGN.md`.
- **Key Surfaces**: Realtime PR Detail, Accordion Disclosures, Trust Score Inspector, WAI-ARIA Combobox Search.

## Slide 6: Hardened Security & Isolation

- **Sandbox Isolation**: Ephemeral Docker containers (`verdict-sandbox:latest`), non-root `sandboxuser`, `--network none`.
- **Token Encryption**: AES-256-GCM token encryption at rest.
- **HMAC Verification**: GitHub Webhook signature validation.

## Slide 7: Empirical Performance & Reliability

- **Sandbox Cold-Start**: P50 latency of **185ms** (46% image size reduction).
- **Database Query Latency**: **1.8ms** average latency via composite index (`@@index([pullRequestId, status])`).
- **Core Web Vitals**: LCP 0.82s – 1.12s, INP 16ms – 28ms, CLS 0.00 – 0.02 (🟢 Good).
- **Staging Capacity**: **120 Req/Sec** sustained webhook ingest.

## Slide 8: Enterprise Operations & Disaster Recovery

- **Health Probes**: `GET /api/health` checking DB & Redis connectivity.
- **Disaster Recovery**: Automated daily physical WAL backups with **6.6-minute measured RTO**.
- **Log Redaction**: Automated secret scrubbing across 1,000 log payloads.

## Slide 9: Cost Efficiency & Scaling Roadmap

- **Total Monthly Spend**: **$94.50/month** (OpenAI API LLM token usage = 70.2%).
- **Optimizations**: OpenAI System Prompt Caching (saving ~$8.50/mo) and `gpt-4o-mini` routing.

## Slide 10: Conclusion & Live Product Links

- **Live Product**: `https://project-verdict.vercel.app/`
- **GitHub Repository**: Synced 1:1 with production deployment.
