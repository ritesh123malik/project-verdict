# Verdict Hackathon Submission FAQ & Evaluator Runbook

This runbook answers likely evaluator, technical reviewer, and judge questions for **Verdict**.

---

## ❓ Frequently Asked Questions (FAQ)

### Q1: Is the judge mode dashboard using mocked fake data?

> **No.** Navigating to `/judge` issues a scoped `judge_session` cookie and queries a real PostgreSQL database populated by real pipeline runs across 3 distinct repository stacks (`verdict-demo/typescript-api`, `verdict-demo/python-service`, `verdict-demo/go-backend`). You can independently re-verify and seed this database by running `npx tsx scripts/seed-judge-demo-data.ts`.

### Q2: What happens if I try to mutate data in Judge Mode?

> **Server-side rejection.** Judge mode is strictly read-only. Any attempt to perform a direct mutation API call (such as `DELETE /api/user/repositories/[id]`) is intercepted on the server layer in [`src/lib/auth/judge-session.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/auth/judge-session.ts) and rejected with `HTTP 403 Forbidden`.

### Q3: Can an LLM agent escape the execution sandbox?

> **No.** Sandbox containers (`verdict-sandbox:latest`) are executed with `--network none`, non-root user (`UID 10001`), read-only root filesystem, hard memory/CPU caps, and a strict 120-second timeout. Furthermore, LLM agents have **zero direct tool execution rights** — only the deterministic worker orchestrator can spin up sandboxes.

### Q4: How is the Trust Score calculated?

> **Mathematical formula**:
> $$\text{TrustScore} = \max\left(0, \min\left(100, 100 \times \frac{C_{\text{confirmed}}}{C_{\text{total}}} - P_{\text{retry}}\right)\right)$$
> Scores start at 100, reward verified claim evidence, and penalize retry rounds (-5 per Codex repair attempt).

---

## 🚀 Quick Runbook for Evaluators

1. **Test Zero-OAuth Judge Access**: Visit [https://project-verdict.vercel.app/judge](https://project-verdict.vercel.app/judge) in an incognito browser window.
2. **Inspect PR Accordions**: Click into PR `#1` or `#2` to view Nike-inspired claim accordions, line coverage, static analysis, and execution logs.
3. **Audit Retry History**: Navigate to `/repositories/verdict-demo/python-service/pr/2/retries` to see Codex repair diff patches and round-by-round verification progress.
