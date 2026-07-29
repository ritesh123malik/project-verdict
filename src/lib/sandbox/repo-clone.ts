import { exec } from "child_process";
import { promisify } from "util";
import { rm, stat } from "fs/promises";
import * as path from "path";

import { getAppClient } from "@/src/lib/github/app-client";
import { CloneTimeoutError, StaleShaError, ExternalServiceError } from "@/src/lib/errors";
import { logger } from "@/src/lib/logger";

// These are mutable for testing
let deps = {
  execAsync: promisify(exec) as any,
  getAppClient: getAppClient,
  rm: rm,
  stat: stat,
};

export function __setRepoCloneDepsForTesting(newDeps: Partial<typeof deps>) {
  deps = { ...deps, ...newDeps };
}

export interface RepoCloneOptions {
  repoFullName: string; // e.g. "owner/repo"
  branchName: string;
  headSha: string;
  jobId: string;
  installationId: number;
}

const WORKSPACE_ROOT = "/tmp/verdict-workspaces";

/**
 * Creates the exact path where a job's workspace should live.
 */
export function getWorkspacePath(jobId: string): string {
  return path.join(WORKSPACE_ROOT, jobId);
}

/**
 * Unconditionally cleans up a workspace directory.
 */
export async function cleanupWorkspace(jobId: string): Promise<void> {
  const workspacePath = getWorkspacePath(jobId);
  try {
    const s = await deps.stat(workspacePath);
    if (s.isDirectory()) {
      await deps.rm(workspacePath, { recursive: true, force: true });
      logger.info("repo-clone", `Cleaned up workspace`, { jobId, workspacePath });
    }
  } catch (err: unknown) {
    if (err.code !== "ENOENT") {
      logger.error("repo-clone", `Failed to clean up workspace`, {
        jobId,
        workspacePath,
        error: err.message,
      });
    }
  }
}

/**
 * Securely clones a shallow copy of a specific PR branch and checks out the exact head SHA.
 * The clone is keyed by jobId into a temporary directory.
 *
 * Note: Cleanup of this directory is generally the responsibility of the *consumer* (e.g., sandbox execution job)
 * once it successfully runs. If this function throws an error, it will automatically clean up after itself.
 */
export async function shallowClone(options: RepoCloneOptions): Promise<string> {
  const { repoFullName, branchName, headSha, jobId, installationId } = options;
  const workspacePath = getWorkspacePath(jobId);

  const octokit = deps.getAppClient(installationId);
  let token: string;
  try {
    const auth = (await octokit.auth({ type: "installation" })) as { token: string };
    token = auth.token;
  } catch (err: unknown) {
    throw new ExternalServiceError("Failed to obtain installation token for cloning", err);
  }

  // Construct secure clone URL with token
  const cloneUrl = `https://x-access-token:${token}@github.com/${repoFullName}.git`;

  try {
    // 1. Shallow clone the specific branch
    // timeout: 60s for cloning, max buffer 50MB for output
    logger.debug("repo-clone", `Starting shallow clone`, { repoFullName, branchName });
    await deps.execAsync(
      `git clone --depth 1 --no-tags --single-branch -b "${branchName}" "${cloneUrl}" "${workspacePath}"`,
      {
        timeout: 60000,
        maxBuffer: 50 * 1024 * 1024,
      },
    );

    // 2. Fetch the specific SHA if it wasn't the exact tip of the branch (which might have moved)
    // Actually, if the branch tip has moved, --depth 1 might not contain our headSha.
    // We should fetch the specific SHA directly.
    logger.debug("repo-clone", `Fetching specific SHA`, { headSha });
    await deps.execAsync(`git fetch --depth 1 origin ${headSha}`, {
      cwd: workspacePath,
      timeout: 30000,
    });

    // 3. Checkout the specific SHA
    await deps.execAsync(`git checkout ${headSha}`, {
      cwd: workspacePath,
      timeout: 10000,
    });

    // 4. Verify checkout
    const { stdout } = await deps.execAsync(`git rev-parse HEAD`, { cwd: workspacePath });
    const actualSha = stdout.trim();
    if (actualSha !== headSha) {
      throw new Error(`Git checkout mismatch. Expected ${headSha}, got ${actualSha}`);
    }

    // 5. Remove git remote origin to prevent any accidental push/fetch of credentials later
    // The token is embedded in the remote URL, so we MUST remove it.
    await deps.execAsync(`git remote remove origin`, { cwd: workspacePath });

    logger.info("repo-clone", `Successfully cloned repository`, {
      repoFullName,
      headSha,
      workspacePath,
    });
    return workspacePath;
  } catch (err: unknown) {
    // Attempt cleanup on failure
    await cleanupWorkspace(jobId);

    if (err.killed && err.signal === "SIGTERM") {
      throw new CloneTimeoutError();
    }

    // If fetch/checkout fails because the SHA doesn't exist on the remote
    if (
      err.message?.includes("couldn't find remote ref") ||
      err.message?.includes("reference is not a tree")
    ) {
      throw new StaleShaError(
        `SHA ${headSha} could not be fetched. It may have been force-pushed over.`,
      );
    }

    throw new ExternalServiceError(`Failed to clone repository: ${err.message}`, err);
  }
}
