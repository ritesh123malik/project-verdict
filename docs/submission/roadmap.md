# Verdict: Forward-Looking Roadmap

This roadmap outlines specific, plausible next steps for Verdict. These are not generic feature requests, but concrete architectural evolutions directly informed by the real limitations encountered and documented while building Volumes 1–4.

---

## 1. Distributed Sandbox Execution (Solving the Concurrency Bottleneck)

_Addresses: Volume 4 Sandbox Concurrency Constraint_

The most pressing architectural need is migrating away from local Docker Engine instances tied to a single Render worker.

- **Phase 1**: Separate the orchestrator worker from the execution worker.
- **Phase 2**: Migrate the execution layer to AWS Firecracker microVMs or a dynamically scaling Kubernetes Job cluster. This allows BullMQ to distribute sandbox execution across hundreds of isolated, ephemeral nodes in parallel, eliminating the 10-PR concurrent bottleneck.

## 2. Advanced Test Runner Detection & Parsing

_Addresses: Volume 2 Analysis Edge Cases_

Currently, Verdict is optimized for standard Jest/Vitest (TypeScript) and PyTest (Python) output formats.

- **Next Step**: Expand the `evidence-parser` service to support a pluggable architecture for Go (e.g., `go test -json`), Rust (`cargo test`), and Ruby (`rspec`).
- **Next Step**: Implement a fallback LLM-based parser that can extract pass/fail claims from completely unrecognized test runner logs when standard JUnit XML is unavailable.

## 3. Interactive Retry Loop Resolution

_Addresses: Volume 2 Patch Conflict Limitation_

When Codex generates a malformed patch, the system currently aborts the run to prevent corruption.

- **Next Step**: Introduce an interactive "Human-in-the-Loop" dashboard view. If a patch fails to apply due to structural conflicts, pause the execution job instead of failing it. Allow the developer to accept, modify, or reject the patch directly in the Verdict UI, then resume the automated test run.

## 4. Environment Mocking Injection

_Addresses: Volume 2 Network Isolation Constraints_

Tests failing because they require runtime downloads or unmocked live APIs is a known side-effect of our strict `network: none` security boundary.

- **Next Step**: Build an "Intelligent Mocking" pre-step into the LLM Agent analysis phase. Before Codex attempts a retry loop, have an agent explicitly identify outgoing network requests in the test suite and automatically inject a local proxy (like MSW - Mock Service Worker) or wiremock configuration into the sandbox environment to intercept those calls safely.

## 5. Token Encryption at Rest

_Addresses: Volume 1 Open Security Risk_

- **Next Step**: Implement application-level envelope encryption (e.g., using AWS KMS or HashiCorp Vault) for all GitHub OAuth tokens and installation secrets before persisting them to the Supabase PostgreSQL database, ensuring strict compliance for enterprise deployments.
