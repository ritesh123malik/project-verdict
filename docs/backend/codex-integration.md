# Codex Integration in Verdict AI

## What "Codex" Means in This Project

When this document and the broader codebase say "Codex invocation," it refers to an **autonomous code-modification agent loop** driven by the **OpenAI Responses API** using a frontier reasoning model (currently `gpt-4o`). This is the architecturally correct approach for server-side autonomous code generation in 2026.

### Why the `@openai/codex` CLI Is Not Used

The `@openai/codex` npm package is a **terminal-native, interactive agent** requiring:

1. A logged-in user session (`codex auth login`)
2. An interactive terminal with PTY allocation
3. Human-in-the-loop confirmation flows

None of these are compatible with a headless server worker. Attempting to wrap the CLI via `spawn` would produce a non-interactive TTY error and hang indefinitely.

The OpenAI documentation explicitly states: _"For programmatic integration, use the Responses API with frontier models optimized for coding."_ This is exactly what Verdict does.

## How the Agent Loop Works

The Codex invocation (`src/lib/codex/invoke.ts`) implements a **tool-calling agent loop** with two tools whose scope is strictly clamped to the cloned workspace directory:

### Tools Granted to the Model

```typescript
// read_file: Reads a file from the workspace
{ name: "read_file",  parameters: { path: string } }

// write_file: Writes/overwrites a file in the workspace
{ name: "write_file", parameters: { path: string, content: string } }

// done: Signals the agent is finished making changes
{ name: "done",       parameters: { summary: string } }
```

### Security Scope Enforcement

Every `read_file` and `write_file` call path-validates the argument against the workspace root using `path.resolve()` comparison:

```typescript
if (!resolvedPath.startsWith(workspaceRoot)) {
  throw new Error(`Path traversal attempt blocked: ${path}`);
}
```

The model is **never given**:

- A shell tool (`exec`, `run_command`, etc.)
- Write access outside the workspace
- Network access
- Credentials or environment variables

This ensures Codex's action surface is identical to what the Docker sandbox already isolates.

### Loop Control

- **Max iterations**: 20 tool calls before the loop is forcibly terminated (prevents runaway token spend)
- **Token budget**: Controlled by the shared `callWithTools` client from Prompt 26
- **Done signal**: The model calls `done()` when it believes changes are complete

## Diff Capture

After the agent loop concludes, the diff is computed by comparing:

- **Before**: Original file snapshots taken before the loop started
- **After**: Current file state in the workspace

The diff is computed using Node's built-in string comparison rendered to unified diff format (via the `diff` npm package or `git diff` inside the workspace if available). This produces a standard unified diff that can be applied with `patch`.

## Evidence Produced

Every Codex fix attempt persists a `CodexFixAttempt` record containing:

| Field            | Purpose                                                    |
| ---------------- | ---------------------------------------------------------- |
| `diffProduced`   | The raw unified diff — primary "Codex built this" evidence |
| `filesModified`  | List of files touched by the agent                         |
| `reasoningTrace` | The model's reasoning steps (from tool call sequence)      |
| `applied`        | Whether the diff was cleanly applied to the workspace      |
| `applyError`     | Error message if patch application failed                  |

## Failure Handling

| Failure Mode                              | Handling                                            |
| ----------------------------------------- | --------------------------------------------------- |
| Model produces no diff / empty response   | Marked as failed; counts against retry cap          |
| Diff does not apply cleanly (conflict)    | `DiffApplyError` logged; counts against retry cap   |
| Loop hits max iterations without `done()` | Partial changes discarded; counts against retry cap |
| OpenAI API error                          | Propagated as a BullMQ job failure for retry        |

Failed attempts still persist their `CodexFixAttempt` record with `applied: false` and the `applyError` field populated — the diff is preserved even when it fails, as it is valuable debugging evidence.

## Re-Verification Loop

On a successful fix application, the worker re-enqueues a `sandbox-execution` job against the same workspace, re-entering the existing pipeline at `EXECUTING`. This closes the full "plan → act → review → retest → repeat" loop described in the hackathon brief.
