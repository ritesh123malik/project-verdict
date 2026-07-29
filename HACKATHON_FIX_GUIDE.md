# Hackathon Fix Guide — What You Must Do (Deadline: 3 Aug 2026)

Code fixes for Judge Mode, seed richness, broken links, API bugs, and deploy templates are already applied in this repo. **You still must complete the steps below** — deploy, secrets, public GitHub, video, Google Doc, and BlockseBlock Final Submit cannot be done from code alone.

**Canonical production URL (use everywhere):** `https://verdict-demo.vercel.app`  
**Judge entry (zero login):** `https://verdict-demo.vercel.app/judge`

---

## Part A — Accounts & services (do once)

### A1. Create a public GitHub repository

1. On GitHub → **New repository** → name e.g. `project-verdict` → **Public**.
2. Do **not** initialize with README if this folder already has code.
3. In this project folder run:

```bash
git remote add origin https://github.com/<YOUR_USER>/<YOUR_REPO>.git
git add -A
git status   # confirm .env is NOT staged
git commit -m "$(cat <<'EOF'
Prepare Verdict for hackathon viability: judge seed, deploy docs, and demo UX.

EOF
)"
git branch -M main
git push -u origin main
```

4. Confirm the repo is **Public** and commit history is visible.
5. Update the GitHub link in `components/verdict/nav/utility-bar.tsx` to your real repo URL (optional polish).

### A2. Supabase project

1. **Strongly recommended:** create a **new dedicated** Supabase project for Verdict (do not reuse a shared DB with unrelated apps).
2. Copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`
   - Pooler Postgres URI → `DATABASE_URL`
   - Direct Postgres URI → `DIRECT_URL`
3. Enable **GitHub OAuth** in Supabase Auth (needed for Connect GitHub; Judge Mode works without it).
4. Add redirect URL: `https://verdict-demo.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for local).
5. Schema note: `npm run seed:judge` auto-creates missing Verdict public tables. Prefer a clean project so you are not sharing tables with other products.

### A3. Redis (Upstash recommended)

1. Create an Upstash Redis database.
2. Copy the Redis URL → `REDIS_URL`.

### A4. OpenAI API key

1. Create a key at [platform.openai.com](https://platform.openai.com/api-keys).
2. Set `OPENAI_API_KEY` and `OPENAI_MODEL=gpt-4o-2024-08-06` (or your chosen model).

### A5. (Optional) GitHub App — only for live webhook pipeline

Skip if you are submitting **Judge Mode + seeded demo** only (enough to pass the viability gate if the UI is rich and credential-free).
If you want live PR → webhook → worker:

1. Create a GitHub App with webhook `https://verdict-demo.vercel.app/api/webhooks/github`.
2. Fill `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`.

---

## Part B — Local verify before deploy

```bash
cp .env.example .env
# Fill required vars: Supabase, DATABASE_URL, DIRECT_URL, REDIS_URL, OPENAI_API_KEY

npx prisma generate
npx prisma migrate deploy   # or prisma db push if you have not applied migrations yet
npm run seed:judge
npm run build
npm run dev
```

Open:

- http://localhost:3000/ → **Enter Judge Mode**
- http://localhost:3000/judge → dashboard with 3 seeded runs
- http://localhost:3000/repositories/verdict-demo%2Ftypescript-api/pr/1 → claims/evidence/timeline
- http://localhost:3000/repositories/verdict-demo%2Fpython-service/pr/2 → Codex retry + diff
- http://localhost:3000/repositories/verdict-demo%2Fgo-backend/pr/3 → exhausted retries

If any of those are empty, re-run `npm run seed:judge` against the same DB you will use in production.

---

## Part C — Deploy Vercel (mandatory)

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your **public** GitHub repo.
2. Framework: Next.js. Root: project root.
3. Set **all** env vars from `.env` (at minimum):

| Variable                        | Required for Judge demo                 |
| ------------------------------- | --------------------------------------- |
| `NEXT_PUBLIC_APP_URL`           | Yes → `https://verdict-demo.vercel.app` |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes                                     |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes                                     |
| `SUPABASE_SERVICE_ROLE_KEY`     | Yes                                     |
| `DATABASE_URL`                  | Yes                                     |
| `DIRECT_URL`                    | Yes                                     |
| `REDIS_URL`                     | Yes                                     |
| `OPENAI_API_KEY`                | Yes                                     |
| `OPENAI_MODEL`                  | Yes                                     |
| `NODE_ENV`                      | `production`                            |
| GitHub / Sandbox vars           | Optional (defaults exist)               |

4. Deploy.
5. In Vercel → Domains → add / claim **`verdict-demo.vercel.app`** (or set `NEXT_PUBLIC_APP_URL` to whatever domain Vercel gives you and use **that** URL everywhere — README, video, Google Doc, BlockseBlock).
6. **Important:** `project-verdict.vercel.app` currently serves an unrelated Vite stub. Do **not** submit that URL.

### C2. Seed production database

Point local `.env` `DATABASE_URL` / `DIRECT_URL` at the **same** Supabase DB used by Vercel, then:

```bash
npx prisma migrate deploy
npm run seed:judge
```

### C3. Incognito viability check (must pass)

In a private window (logged out):

1. Open `https://verdict-demo.vercel.app/` — loads, no login wall.
2. Click **Enter Judge Mode** (or open `/judge`).
3. Dashboard shows 3 runs with trust scores.
4. Open TS PR → Claims / Evidence / Timeline populated.
5. Open Python PR → Retries shows Codex diff.
6. Open Go PR → failed score + 3 retries.
7. Open `/api/health` — DB healthy (Redis should be healthy if Upstash is correct).

Tick every box in `docs/submission/final-verification-record.md` that you actually verified.

---

## Part D — Optional worker (live pipeline)

Only if you want a live webhook story in the video:

1. Push `render.yaml` to GitHub.
2. On Render → New Blueprint → select repo.
3. Set the same env vars as Vercel + real `SANDBOX_*` on a host with Docker.
4. Confirm webhook delivery → pipeline run appears in the UI.
5. Check §4 in `final-verification-record.md`.

If you skip this, **say honestly in the Google Doc / FAQ** that judges use pre-seeded Judge Mode evidence from the evaluation pipeline schema (claims, checks, Codex diffs). Do not claim a live webhook if it is not running.

---

## Part E — Submission artifacts (mandatory)

### E1. Demo video (≤ 3:00)

Record against the **live** URL, not localhost.
Suggested timeline (~2:45):

1. Landing → Enter Judge Mode (15s)
2. Dashboard trust scores (20s)
3. TS PR claims + evidence (40s)
4. Python PR Codex retry + diff (40s)
5. Go PR honest failure / exhausted retries (30s)
6. Trust score page formula (20s)
7. Brief Codex build story / architecture (20s)
   Upload to YouTube/Loom **unlisted or public**. Keep under 3 minutes.

### E2. Project Description Google Doc

1. Copy content from `docs/submission/project-description.md`.
2. Share → **Anyone with the link can view**.
3. Verify in an Incognito window.

### E3. BlockseBlock submission

1. https://blockseblock.com/dashboard → Create Project.
2. Track: **Building Evals** (and mention UX for Agentic Applications in the doc).
3. Paste: Deployed URL, GitHub URL, Demo video URL, Google Doc URL.
4. Toggle both Notes → Continue → **Final Submit**.
5. Confirm dashboard shows **Submitted** (not Draft).

---

## Part F — What was fixed in code (already done)

| Fix                                        | Why it mattered                                        |
| ------------------------------------------ | ------------------------------------------------------ |
| Rich `scripts/seed-judge-demo-data.ts`     | Claims, evidence, retries, Codex diffs, logs, timeline |
| Landing **Enter Judge Mode** CTA           | Zero-credential path for judges                        |
| `/docs` + `/status` pages                  | Stopped 404 nav links                                  |
| Search `ownerLogin` → `owner`              | Search API crash                                       |
| Judge guards on notification mutations     | Read-only judge mode                                   |
| Telemetry works without OAuth              | Judge can see telemetry                                |
| Repo card → latest PR                      | Demo navigation works                                  |
| Removed hardcoded API key from demo script | Security                                               |
| Canonical URL → `verdict-demo.vercel.app`  | Stop conflicting URLs                                  |
| `render.yaml` + `npm run seed:judge`       | Deploy / seed ergonomics                               |
| GitHub/Sandbox env defaults                | Vercel UI deploy without full GitHub App               |

---

## Part G — Day-of checklist (before Final Submit)

- [ ] Live URL opens in Incognito
- [ ] `/judge` works without login
- [ ] Three PR deep-dives show real content (not empty states)
- [ ] GitHub repo is public
- [ ] Video ≤ 3:00 and public/unlisted
- [ ] Google Doc “anyone with link”
- [ ] BlockseBlock status = **Submitted**
- [ ] Do not submit until the above are true — Final Submit is irreversible

---

## Need help?

If deploy fails on env validation, copy the exact Vercel build error. Most failures are missing `DATABASE_URL`, `REDIS_URL`, or Supabase keys. If Judge Mode redirects to sign-in, the `judge_session` cookie was not set — hard-refresh `/judge` over HTTPS.
