# Verdict Pitch Deck

_Note: This is the markdown source for the pitch deck slides. Render this content into your slide software (e.g., Google Slides, Pitch, PowerPoint). When inserting screenshots, ensure they are freshly taken from the final, polished production deployment at `https://verdict-demo.vercel.app`, not localhost._

---

## Slide 1: Title

**Title:** Verdict: Autonomous Codex PR-Verification Pipeline
**Subtitle:** Verifying AI code with hard evidence, not hallucinations.
**Visual:** The Verdict logo, clean and modern on a dark background.

---

## Slide 2: The Problem

**Title:** The AI Evaluation Gap
**Content:**

- AI agents are writing more code and opening full pull requests.
- Humans are still evaluating these PRs by simply reading the diff.
- **The Catch:** LLMs generate plausible-looking code that often fundamentally fails to execute or breaks existing tests.
- **The Result:** We merge broken code because an unverified AI claim is just an hallucination.

---

## Slide 3: The Solution

**Title:** Execution > Speculation
**Content:**

- Verdict is an evaluation engine that verifies agent PRs by _actually running the code_.
- **How it works:**
  1. Parses PRs for testable claims using read-only agents.
  2. Executes the code in a secure, network-isolated Docker sandbox.
  3. Evaluates output for test passes, coverage, and static analysis.
     **Visual:** [Insert Screenshot: The "Evidence" tab showing a Sandbox execution result from the live production app.]

---

## Slide 4: The Codex Retry Loop

**Title:** True Agentic Workflow
**Content:**

- What happens when the AI writes bad code? Verdict fixes it.
- **The Loop:**
  - **Fail:** Sandbox tests fail.
  - **Analyze:** Verdict feeds the error logs back to Codex.
  - **Fix:** Codex generates a new patch to resolve the failure.
  - **Re-test:** The worker applies the patch and re-runs the sandbox.
- Autonomous multi-step execution loop—planning, fixing, and reviewing without human intervention.
  **Visual:** [Insert Screenshot: The "Retries" tab showing Codex generating a fix and a successful re-verification from the live app.]

---

## Slide 5: System Architecture

**Title:** Built for Scale & Isolation
**Content:**

- **Frontend/API:** Next.js 15 (App Router)
- **Database:** Supabase (PostgreSQL + RLS)
- **Orchestration:** BullMQ via Upstash Redis
- **Worker:** Node.js Worker on Render
- **Isolation:** Docker Engine (`network: none`)
- **AI:** OpenAI (Read-only execution boundary)
  **Visual:** [Embed: `docs/diagrams/architecture.svg`]

---

## Slide 6: Traction & Telemetry

**Title:** Real Data, Real Results
**Content:**

- **Pipeline Execution:** Successfully verifies multi-language stacks (TypeScript, Python, Go).
- **Explainable Metrics:** Every PR receives an evidence-backed Trust Score.
- **Cost Efficiency:** Live telemetry dashboard tracks OpenAI API token usage and pipeline costs across all evaluations.
  **Visual:** [Insert Screenshot: The "Telemetry" dashboard showing Pipeline Costs and Stage Timing from the live production app.]

---

## Slide 7: The Team

**Title:** Built By
**Content:**

- [Your Name/Team Name]
- Hackathon Track: Building Evals × UX for Agentic Applications

---

## Slide 8: Close

**Title:** Try Verdict Today
**Content:**

- **Live Demo:** `https://verdict-demo.vercel.app`
- **Judge Mode:** Zero-OAuth, instant read-only access to our real pipeline execution data (`/judge`).
  **Visual:** [Insert Screenshot: The Hero Section of the live landing page.]
