# Workspace Lifecycle

This document explicitly defines the lifecycle rules for ephemeral workspaces used during repository cloning and sandbox execution.

## The Threat

If workspaces are leaked (e.g. failing to delete a directory after an error), the host machine running the queue workers will rapidly exhaust disk space during heavy verification loads or repeated pipeline failures.

## Lifecycle Guarantee

**No workspace directory shall outlive its verification job.**

### Stage 1: Creation (`repo-clone`)

The `repo-clone` background job creates a new directory in `/tmp/verdict-workspaces/{jobId}/`.

- **Success Path**: The directory is successfully populated with the PR code. The `repo-clone` job **must not** clean it up. Ownership of the directory is explicitly transferred to the downstream `sandbox-execution` job.
- **Failure Path**: If the clone times out, fails to authenticate, or encounters a stale SHA, the `shallowClone` helper catches the error and unconditionally deletes the directory before bubbling the error up to the worker.

### Stage 2: Mounting & Execution (`sandbox-execution`)

The `sandbox-execution` job receives the path to the workspace. It is the final consumer of the directory.

- It mounts the workspace into a Docker container with appropriate permissions (e.g., read-only for source, read-write for coverage output).
- **Unconditional Cleanup**: The `sandbox-execution` worker _must_ wrap its entire execution in a `try...finally` block. Inside the `finally` block, it must forcefully recursively delete the workspace directory, regardless of whether the tests passed, failed, or the container crashed.

### Stage 3: Failsafe Sweep

In the event of a hard process crash (e.g., the Node process running the worker is `SIGKILL`ed, bypassing `finally` blocks), orphaned directories might persist. A scheduled cron job (or an initialization routine when workers start up) scans `/tmp/verdict-workspaces/` for directories older than the maximum job timeout (e.g., 2 hours) and forcefully deletes them.

## Security Constraints

- **Credentials**: The GitHub token used for cloning is injected directly into the HTTPS clone URL. We explicitly run `git remote remove origin` immediately after the checkout succeeds to ensure the token is stripped from `.git/config` before the sandbox container is ever granted access to the directory.
- **No Execution at Clone Time**: The `repo-clone` job never runs `npm install`, `make`, or any scripts within the repo. Execution strictly belongs inside the isolated container during the `sandbox-execution` phase.
