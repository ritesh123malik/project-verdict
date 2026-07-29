# Verdict: 2-Minute Demo Video Script & Walkthrough

This document records the exact 2-minute video script, visual cue timing, and feature walkthrough for **Verdict: Autonomous AI PR Evaluation Engine**.

---

## 🎬 2-Minute Video Script & Visual Cue Schedule

| Time Mark       | Visual Cue / Screen                      | Voiceover Script                                                                                                                                                                                                                  | Feature Highlighted             |
| --------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| **0:00 – 0:15** | Public Landing Page (`/`) & Title        | _"Engineering teams are drowning in AI-generated pull requests. Reviewers waste hours reading diffs, hoping the code works. Verdict solves this by executing code inside isolated sandboxes to verify PR claims before merging."_ | Core Vision & Problem Statement |
| **0:15 – 0:40** | GitHub PR Webhook -> `/dashboard`        | _"When a PR opens on GitHub, Verdict automatically ingests the webhook, extracts verifiable claims, and spins up a temporary Docker container with zero network access (`--network none`) to execute test evidence."_             | Ingest & Sandbox Isolation      |
| **0:40 – 1:05** | PR Detail Accordion (`/pr/1`) & Claims   | _"On the PR detail page, disclosure accordions reveal extracted claims, line coverage, static analysis, and execution logs. A single glance shows exactly what passed and what failed."_                                          | Nike-Inspired Accordion UX      |
| **1:05 – 1:30** | Codex Repair Loop & Retries (`/retries`) | _"When verification fails, Verdict doesn't stop. It invokes Codex repair agents to generate targeted code fixes, re-runs sandboxed tests, and loops up to 3 rounds until claims pass."_                                           | Autonomous Codex Repair Loop    |
| **1:30 – 1:50** | Trust Score Inspector (`/trust-score`)   | _"Verdict computes an objective 0 to 100 Trust Score backed by empirical math, giving teams immediate confidence to auto-merge or inspect failing evidence."_                                                                     | Mathematical Trust Scoring      |
| **1:50 – 2:00** | Live Link & Wrap-Up (`/judge`)           | _"Experience Verdict live with zero credential friction at `/judge`. Autonomous PR verification — evidence over claims."_                                                                                                         | Hackathon Call-to-Action        |

---

## 🛠️ Video Production Verification

- **Duration Target**: Strictly 2 minutes (120 seconds).
- **Tone**: Technical, clear, evidence-focused.
- **Zero Credential Wall**: Direct judge link (`https://project-verdict.vercel.app/judge`) highlighted for evaluators.
