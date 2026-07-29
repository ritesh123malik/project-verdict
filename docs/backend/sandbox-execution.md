# Sandbox Execution Engine

The Sandbox Execution Engine is the core mechanism by which Verdict physically verifies PR claims. Rather than simply using an LLM to read a diff and guess whether the tests pass, Verdict runs the code in an isolated Docker container and evaluates the actual structured results.

## Threat Model & Security Boundaries

By design (established in Volume 1), we treat all PR code as **untrusted**. We enforce strict isolation on execution workloads:

1. **No Outbound Network**: The Docker container is executed with `--network none`.
   - **Important Limitation**: Because of this, tests that require downloading dependencies at runtime (e.g. `npm install` inside the execution run itself, downloading binaries, reaching out to third party APIs) will **legitimately and inherently fail**.
   - This is not a bug. It is a documented feature of our strict isolation boundary. If a claim requires outbound network verification, our engine correctly records it as un-verifiable in this environment.

2. **Per-Execution Isolation**:
   - Every single VerificationRun gets its own _fresh_ Docker container. We never reuse containers "for speed."
   - The workspace (cloned in an earlier pipeline step) is mounted read-write, but once the execution completes, the container is destroyed unconditionally.

3. **Resource Caps**:
   - `memoryLimitMb`: Containers are strictly bounded by `--memory`.
   - `timeoutMs`: Every shell command in the execution plan is enforced via the `timeout` utility natively within the container. Timeouts are treated as **legitimate evidence** of a test hanging, not as transient infrastructure errors.

4. **Output Size Capping**:
   - Malicious or looping code can flood `stdout` and `stderr` to exhaust database storage (DoS).
   - All captured outputs are automatically truncated to a max byte threshold (e.g., 100KB) before database persistence.

## Architecture

The sandbox execution is driven by a non-LLM worker. This prevents prompt-injection attacks from easily spawning runaway terminal commands. LLM Agents are restricted to passing a structured `ExecutionPlan` downstream via the database, and the pure TypeScript `worker.ts` handles the execution safely.
