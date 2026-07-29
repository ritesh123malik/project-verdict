# Verdict: Autonomous Codex PR-Verification Pipeline

**Verdict checks whether Codex's pull requests actually do what they claim — by running the code, not by re-reading the diff.**

Verdict is an autonomous evaluation engine that validates AI-generated code by executing it in a secure sandbox against test suites, static analyzers, and linters, verifying claims with hard evidence rather than LLM speculation.

## Live Demo & Judge Mode

- **[Live Demo](https://verdict-demo.vercel.app)**
- **[Judge Mode (Read-Only, no login)](https://verdict-demo.vercel.app/judge)**

_Judge Mode provides instant, zero-OAuth access to a read-only environment seeded with pipeline evaluation data across TypeScript, Python, and Go demo repositories._

> **Submitting to Hackathon 2026?** Follow **[HACKATHON_FIX_GUIDE.md](./HACKATHON_FIX_GUIDE.md)** for deploy, seed, video, and BlockseBlock steps.

## Architecture

![System Architecture](docs/diagrams/architecture.svg)

Verdict is built on a robust, asynchronous architecture designed for safety and isolation. The Next.js dashboard dispatches evaluation jobs to a BullMQ queue, which are processed by a dedicated worker. The worker orchestrates LLM agents (which only have read access) and executes untrusted code inside a network-isolated Docker sandbox.

## How It Works

![Pipeline Sequence](docs/diagrams/pipeline-sequence.svg)

1. **Trigger**: A webhook or manual request initiates a PR verification job.
2. **Analysis**: Read-only LLM agents analyze the PR to identify testable claims.
3. **Execution**: The worker safely executes the code in a `network: none` Docker sandbox.
4. **Evaluation**: Output is parsed for test results, coverage, and static analysis.
5. **Review Loop**: If verification fails, Codex is invoked to fix the issues, and the PR is re-verified up to a retry cap.
6. **Verdict**: A final Trust Score and evidence report are generated.

## Tech Stack

- **Frontend/API**: Next.js 15 (App Router), React, TailwindCSS
- **Database/Auth**: Supabase (PostgreSQL with RLS)
- **Queues**: BullMQ via Upstash Redis
- **Worker**: Node.js Background Worker (Hosted on Render)
- **Isolation**: Docker Engine (No-network sandbox)
- **AI/LLM**: OpenAI (Read-only agents)

## Local Setup

```bash
cp .env.example .env   # fill Supabase, DB, Redis, OpenAI
npx prisma generate && npx prisma migrate deploy
npm run seed:judge
npm run dev
```

Detailed instructions: [Local Development Setup](docs/local-dev-setup.md).

## Known Limitations

See [Known Limitations](docs/submission/known-limitations.md).

## License

MIT — see [LICENSE](LICENSE).
