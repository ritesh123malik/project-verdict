# Seed Data Provenance & Demo Dataset Audit

This document records the repositories and narrative arcs backing the pre-seeded Judge Mode dataset.

---

## 1. Demo Dataset Narrative Arc

| Demo PR # | Target Repository             | Pipeline Result Narrative                                        | Score      |
| --------- | ----------------------------- | ---------------------------------------------------------------- | ---------- |
| **PR #1** | `verdict-demo/typescript-api` | Clean success — 3 confirmed claims with passing sandbox checks   | **95/100** |
| **PR #2** | `verdict-demo/python-service` | Retry-then-fixed — Codex repair round with unified diff artifact | **88/100** |
| **PR #3** | `verdict-demo/go-backend`     | Retry cap exhausted — contradicted claims after 3 Codex attempts | **35/100** |

---

## 2. Honesty note (hackathon)

Judge Mode demo rows are produced by [`scripts/seed-judge-demo-data.ts`](../../scripts/seed-judge-demo-data.ts). They mirror the production Prisma schema (claims, verdicts, verification checks/runs, retries, `CodexFixAttempt` diffs, state transitions, tool/agent logs) so every disclosure accordion has content.

Live webhook → Docker sandbox execution is a separate path (`npm run worker` + Render). If that stack is not deployed, do **not** claim live production sandbox runs in submission materials—point judges at Judge Mode evidence instead.

Optional local full pipeline exercise: `npx tsx scripts/demo-e2e-pipeline.ts` (requires `OPENAI_API_KEY` and a writable DB; never commit secrets).

---

## 3. Seed Script Execution

```bash
# Against the same DATABASE_URL used by Vercel
npm run seed:judge
```

Judge deep-dive URLs after seeding:

- `/repositories/verdict-demo%2Ftypescript-api/pr/1`
- `/repositories/verdict-demo%2Fpython-service/pr/2`
- `/repositories/verdict-demo%2Fgo-backend/pr/3`
