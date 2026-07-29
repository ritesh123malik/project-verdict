# Verdict: Project Description

_Note: This document is the source of truth for the required Google Doc submission. Ensure the Google Doc permissions remain set to "Anyone with the link can view."_

**Hackathon Track:** Building Evals × UX for Agentic Applications

## Problem Statement

As AI coding agents move from generating snippets to opening full pull requests, a dangerous gap has emerged: we are still evaluating agentic work using human workflows. When an agent opens a PR, developers typically review the code diff—but an LLM can easily generate a plausible-looking diff that fundamentally fails to execute or breaks existing tests. An untested backup is not a backup, and an unverified AI claim is just an hallucination. The pain point isn't generating code; it's the steep erosion of trust when plausible-looking PRs fail at runtime. We need an evaluation engine that verifies agent claims by _running_ the code, not by re-reading the diff.

## Technical Stack

Verdict is built on a robust, asynchronous architecture designed for secure execution and scale:

- **Frontend/API:** Next.js 15 (App Router), React, TailwindCSS
- **Database & Authentication:** Supabase (PostgreSQL with Row Level Security)
- **Queues & Orchestration:** BullMQ via Upstash Redis
- **Background Worker:** Node.js (Hosted on Render)
- **Isolated Execution:** Docker Engine (network-isolated sandbox containers)
- **AI/LLM:** OpenAI (Agents operate with strictly read-only access)

## Use of Codex

Verdict leverages Codex not just as a code generator, but as an active participant in a "planning, multi-step execution, and review loop" architecture. Rather than giving an LLM direct root access to run commands, Verdict enforces a strict security boundary: the orchestration engine runs the code in an isolated sandbox, and the LLM agent evaluates the output.

Most importantly, Verdict implements a powerful **Codex Retry Loop**. When a PR fails verification (e.g., tests fail in the sandbox), the pipeline doesn't just surface the error. It actively invokes Codex, feeding it the failure logs, the test output, and the original claim. Codex analyzes the failure, plans a fix, and generates a new code diff. The orchestrator then applies this patch and loops back to re-verify the PR in the sandbox. This autonomous multi-step execution loop—analyze, test, fail, fix, re-test—directly demonstrates how agentic applications can move beyond one-shot generation into resilient, self-correcting workflows.
