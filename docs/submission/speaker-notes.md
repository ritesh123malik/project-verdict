# Verdict: Live Presentation & Q&A Speaker Notes

**Target Duration:** ~4:30 Minutes (leaves time for Q&A)
**Goal:** Deliver a compelling live narrative that proves the core value (autonomous execution > hallucinated diffs) and gracefully transitions into a live, unscripted demo if prompted by judges.

---

## Part 1: The Hook (1:00)

**[Slide 1: Title]**

- "Hi everyone. We're presenting Verdict, an evaluation engine that verifies agentic code by actually running it, not by just reading the diff."

**[Slide 2: The Problem]**

- "The problem we set out to solve is the AI evaluation gap. We have agents opening full pull requests now. But how do human developers review them? Usually, we just look at the diff. The issue is that LLMs are incredibly good at writing plausible-looking code that fundamentally breaks at runtime."
- "If an agent hallucinates a variable name, the diff looks fine, but the PR is broken. An unverified AI claim destroys trust."

**[Slide 3: The Solution]**

- "Verdict solves this by prioritizing execution over speculation. When an agent opens a PR, Verdict doesn't just read it. It spins up a network-isolated Docker sandbox and runs the test suite against that code to see what actually happens."

---

## Part 2: The Core Mechanism (1:30)

**[Slide 4: The Codex Retry Loop]**

- _(Pause here. This is the most important part of the pitch.)_
- "But catching the error isn't enough. We wanted to build a true agentic workflow—planning, multi-step execution, and review loops."
- "When a sandbox test fails in Verdict, the pipeline doesn't stop. It actively feeds the error logs and the test output back to Codex. Codex analyzes its failure, plans a fix, and generates a new code patch. Our orchestration worker then applies that patch and re-runs the tests. We've built an autonomous self-correcting loop."

**[Slide 5: System Architecture]**

- "To make this safe, we built a strict security boundary. Next.js dispatches jobs via Upstash Redis to a Node.js worker. The worker orchestrates the LLM agents, which are entirely read-only. The untrusted code is executed inside a `network: none` Docker container."

---

## Part 3: Proof & Close (1:00)

**[Slide 6: Traction & Telemetry]**

- "This isn't theoretical. We're successfully verifying multi-language stacks today. Our telemetry dashboard tracks exact OpenAI token costs and the effectiveness of those retry loops across the entire organization."

**[Slide 7 & 8: Close]**

- "Verdict is live. You can visit our zero-OAuth Judge Mode right now and explore the real pipeline data for yourself. Thank you."

---

## Anticipated Q&A / Live Pivot Points

_Note to Speaker: Rehearse navigating to these screens in Judge Mode (`/judge`) while talking so there's no dead air if a judge asks._

**Q: "Can you actually show me the retry loop happening?"**

- **Action:** Click into a repository -> Select a PR that has "2/3 Retries" on its status badge.
- **Talk Track:** "Absolutely. Here is a PR where the agent initially failed the test suite. If I click on the 'Retries' tab, you can see the exact error log we caught in the sandbox, followed by Codex's autonomous analysis, the diff it generated to fix the error, and the final green checkmark when we re-verified the patch."

**Q: "How do you calculate the Trust Score?"**

- **Action:** Click the "Trust Score" tab on any PR.
- **Talk Track:** "It's fully explainable. We look at three hard metrics from the sandbox execution: Test Pass Rate, Static Analysis, and Code Coverage delta. You can see the exact breakdown of how we arrived at the score right here."

**Q: "What if the code is malicious?"**

- **Action:** Keep the dashboard open but refer back to architecture verbally.
- **Talk Track:** "The code is executed by our worker in a Docker sandbox with the `--network none` flag. It has no internet access and is completely isolated from the host machine and the LLM orchestration layer."
