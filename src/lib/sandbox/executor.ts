import { randomBytes } from "crypto";

import { execa, ExecaError } from "execa";

import { ExecutionPlan, ExecutionResult } from "./execution-plan";

import { SandboxUnavailableError } from "@/src/lib/errors";
import { logger } from "@/src/lib/logger";

const MAX_STDOUT_BYTES = 100 * 1024; // 100KB

/**
 * Orchestrates the execution of a set of commands within an isolated Docker sandbox.
 */
export async function executePlan(
  workspacePath: string,
  plan: ExecutionPlan,
): Promise<ExecutionResult> {
  const containerId = `verdict-sandbox-${randomBytes(8).toString("hex")}`;
  const startTime = Date.now();
  let resultExitCode = 0;
  let combinedStdout = "";
  let combinedStderr = "";
  let finalStatus: "success" | "failure" | "timeout" = "success";

  try {
    // 1. Start the container in a detached, daemonized state.
    // Mount the workspace to /sandbox/workspace, disable networking, and enforce memory limits.
    try {
      await execa("docker", [
        "run",
        "-d",
        "--rm",
        "--name",
        containerId,
        "--network",
        "none",
        "--memory",
        `${plan.memoryLimitMb}m`,
        "-v",
        `${workspacePath}:/sandbox/workspace`,
        "verdict-sandbox",
        "sleep",
        "3600",
      ]);
    } catch (startError: unknown) {
      throw new SandboxUnavailableError(
        `Failed to start sandbox container: ${startError.stderr || startError.message}`,
        startError,
      );
    }

    // 2. Execute each command sequentially
    for (const cmd of plan.commands) {
      const cmdStart = Date.now();
      try {
        // We run `sh -c "timeout -t <secs> <command>"` inside the container
        // Note: alpine's busybox timeout takes seconds, either as `timeout -t <secs>` or `timeout <secs>`
        // Modern busybox uses `timeout <secs> <command>`
        const timeoutSecs = Math.ceil(cmd.timeoutMs / 1000);

        const { stdout, stderr, exitCode } = await execa(
          "docker",
          [
            "exec",
            containerId,
            "sh",
            "-c",
            `timeout ${timeoutSecs} sh -c '${cmd.command.replace(/'/g, "'\\''")}'`,
          ],
          {
            reject: false, // Don't throw on non-zero exit codes, we want to capture them
          },
        );

        if (stdout) combinedStdout += `${stdout}\n`;
        if (stderr) combinedStderr += `${stderr}\n`;

        if (exitCode !== 0) {
          // Alpine's timeout exits with 143 (SIGTERM) or 137 (SIGKILL) if timed out
          // Actually, busybox `timeout` exits with 143 usually.
          if (exitCode === 143 || exitCode === 137 || Date.now() - cmdStart >= cmd.timeoutMs) {
            finalStatus = "timeout";
          } else {
            finalStatus = "failure";
          }
          resultExitCode = exitCode ?? 1;
          break; // Stop executing further commands on first failure
        }
      } catch (execError: unknown) {
        // Hard failure of the exec wrapper itself
        combinedStderr += `\nInternal Execution Error: ${execError.message}\n`;
        finalStatus = "failure";
        resultExitCode = 1;
        break;
      }
    }
  } finally {
    // 3. Unconditionally destroy the container
    try {
      await execa("docker", ["rm", "-f", containerId]);
    } catch (cleanupError: unknown) {
      logger.error("sandbox-cleanup", `Failed to clean up container ${containerId}`, {
        error: cleanupError.message,
      });
    }
  }

  const durationMs = Date.now() - startTime;

  return {
    status: finalStatus,
    exitCode: resultExitCode,
    stdoutSummary: truncate(combinedStdout, MAX_STDOUT_BYTES),
    stderrSummary: truncate(combinedStderr, MAX_STDOUT_BYTES),
    durationMs,
  };
}

function truncate(text: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(text);
  if (bytes.length <= maxBytes) {
    return text;
  }

  const truncatedBytes = bytes.slice(0, maxBytes);
  const decoder = new TextDecoder("utf-8", { fatal: false });
  return decoder.decode(truncatedBytes) + "\n...[TRUNCATED]";
}
