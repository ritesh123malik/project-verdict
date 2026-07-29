# Logging Conventions

This document defines the conventions for structured logging across the Verdict evaluation pipeline and application code.

## Core Principles

1. **No raw `console` calls:** Application code must never use `console.log`, `console.error`, `console.warn`, or `console.info`. Always use the structured logger imported from `src/lib/logger.ts`.
2. **Context is required:** The first argument to every logger method is a `context` string. This string must identify the logical module or pipeline stage emitting the log (e.g., `"github-webhook"`, `"env-validation"`, `"claim-extractor"`). This allows tracing logs across distributed asynchronous processes without heavy tracing infrastructure.
3. **Structured metadata:** Use the optional `meta` argument (an object) to attach structured data to a log message. In production, this data is preserved as JSON properties instead of stringified inline.

## Log Levels

The logger respects the `LOG_LEVEL` environment variable. By default, it is set to `info`.

### `error`

- **Use for:** Genuine, unexpected failures that require intervention or degrade user experience.
- **Example:** Unhandled API exceptions, database connectivity failures, validation of critical setup data.
- **Rules:** When catching an error, pass the raw `Error` object as the second or third argument so the logger can extract and preserve the stack trace.
  ```typescript
  // Correct
  logger.error("github-webhook", "Failed to parse webhook payload", err);
  // Correct
  logger.error("github-webhook", err);
  ```

### `warn`

- **Use for:** Recoverable issues, deprecations, or unexpected states that do not fail the overall operation.
- **Example:** Rate limits nearing exhaustion, fallbacks being used, malformed data that was safely skipped.
- **Rules:** Do not use `warn` for routine "did not match" logic unless the non-match implies something is potentially misconfigured.

### `info`

- **Use for:** Major lifecycle events and pipeline stage transitions.
- **Example:** "Starting PR evaluation", "Agent finished claim extraction", "Job successfully queued".
- **Rules:** Do not log full request/response bodies or noisy high-volume events at the `info` level. Keep `info` logs sparse and meaningful.

### `debug`

- **Use for:** Verbose, high-frequency debugging information.
- **Example:** Dumping HTTP request payloads, granular agent reasoning steps, intermediate state transitions.
- **Rules:** `debug` logs are completely suppressed in production (unless `LOG_LEVEL=debug` is explicitly set). Use this for anything that a developer might need to step through logic, but an operator wouldn't care about during normal monitoring.

## Security and Secrets

**The logger must never log secret values.**
While the logger includes a basic best-effort redaction heuristic (replacing values of keys containing "token", "secret", "password", etc.), you must exercise manual discipline.

- Never log full HTTP Authorization headers.
- Never log raw API response objects blindly without picking the safe keys to log.
- Never dump `process.env`.
