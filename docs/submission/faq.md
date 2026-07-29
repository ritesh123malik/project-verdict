# Frequently Asked Questions (Judge Panel Q&A)

This document anticipates specific questions from a technical judging panel, providing honest, evidence-backed answers rooted directly in the real architecture we built across Volumes 1-4.

### 1. How do you prevent the evaluation agent from hallucinating a verdict?

We don't just ask the LLM "did the test pass?" and trust its answer. As implemented in our citation-validation mechanism (Volume 2), the LLM agent is forced to return exact string citations (e.g., `<test_output>1 failing</test_output>`) from the raw sandbox logs. The orchestration worker then validates that those exact citations actually exist in the raw output payload. If the agent hallucinates a passing verdict but cannot provide a valid citation from the logs proving it, the orchestrator rejects the evaluation and forces a retry. The final trust score is anchored in hard data, not LLM vibes.

### 2. What happens if Codex can never fix the bug?

We implemented a hard retry cap (Volume 2). The system does not loop infinitely. If an AI-authored PR fails the sandbox tests, the Codex retry loop is invoked to attempt a fix. If it fails again, it retries up to a strict maximum (default 3 times). If the cap is exhausted, the orchestration loop halts, explicitly logs that the retry limit was hit, and finalizes the Trust Score with the failing evidence. The PR is honestly flagged as broken, preventing bad code from being merged.

### 3. How is this different from just asking an LLM to review the diff?

Asking an LLM to review a diff relies entirely on the LLM's internal speculation—it is guessing what the code _might_ do at runtime. Verdict relies on execution. As defined in our execution architecture (Volume 2), the LLM is completely isolated from the execution layer. A Node.js worker pulls down the code and runs the actual test suite inside a `network: none` Docker sandbox. The evaluation is based on real JUnit XML output, test pass/fail exit codes, and coverage reports. We are measuring reality, not simulating it.

### 4. What is your biggest technical risk/limitation?

Our biggest current limitation is sandbox execution concurrency (documented in our scalability review, Prompt 104). Right now, the Node.js background worker spins up local Docker containers on the host machine to execute untrusted code. A single host can only run so many concurrent Docker containers before CPU and memory limits cause test timeouts, which would falsely flag PRs as failing. We are currently bound by the physical limits of our single Render worker instance.

### 5. How would this scale beyond a hackathon?

To scale beyond a single host, we would need to replace the local Docker Engine integration with a distributed compute grid (as outlined in our Volume 4 Scalability Review). The most logical path is migrating the execution layer to AWS Firecracker microVMs or a horizontally scaling Kubernetes Job cluster, allowing the BullMQ queue to distribute sandbox execution across hundreds of isolated nodes simultaneously rather than queuing them on a single machine.

### 6. What did Codex actually build vs. what did you build?

**Codex** operated as a relentless, autonomous engineer. It wrote the actual Next.js App Router components, the Supabase schema and RLS policies, the BullMQ worker implementation, the Docker sandbox configurations, and the test suites across Volumes 1-4.
**The Human** acted as the Principal Architect and Product Manager. We defined the strict security boundaries (LLMs cannot run commands, only workers can), enforced the "hard execution > diff reading" philosophy, managed the repository architecture, and orchestrated the prompt sequence (Volumes 1-5). Codex wrote the code; the human guided the strategy and enforced the rules.
