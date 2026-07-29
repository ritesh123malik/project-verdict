import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

import { logger } from "@/src/lib/logger";

const execAsync = promisify(exec);

export interface DiffApplyResult {
  applied: boolean;
  applyError?: string;
}

/**
 * Applies a unified diff to a workspace directory using the `patch` command.
 *
 * The diff is written to a temp file, applied with `patch -p1 --forward`,
 * then the temp file is cleaned up unconditionally.
 *
 * Returns { applied: true } on clean application.
 * Returns { applied: false, applyError } on conflict or malformed diff.
 * Never throws — callers should check the returned flag.
 */
export async function applyDiff(workspaceRoot: string, diff: string): Promise<DiffApplyResult> {
  if (!diff || diff === "(no changes produced)") {
    return { applied: false, applyError: "Empty or no-op diff — nothing to apply" };
  }

  let patchFile: string | null = null;

  try {
    // Write the diff to a temp file
    patchFile = path.join(os.tmpdir(), `verdict-patch-${Date.now()}.diff`);
    await fs.writeFile(patchFile, diff, "utf-8");

    // Apply with `patch -p1 --forward --batch`
    // -p1   strips the first path component (a/ b/ prefix from unified diffs)
    // --forward  refuse to apply already-applied patches
    // --batch    fail instead of prompting interactively
    const { stdout, stderr } = await execAsync(`patch -p1 --forward --batch < "${patchFile}"`, {
      cwd: workspaceRoot,
    });

    logger.info("apply-diff", "Patch applied successfully", { stdout: stdout.slice(0, 500) });
    return { applied: true };
  } catch (err: unknown) {
    const detail =
      (err.stderr && err.stderr.trim()) ||
      (err.stdout && err.stdout.trim()) ||
      err.message ||
      "unknown error";
    logger.warn("apply-diff", "Patch application failed", { error: detail, message: err.message });
    return {
      applied: false,
      applyError: `patch command failed: ${detail.slice(0, 2000)}`,
    };
  } finally {
    if (patchFile) {
      await fs.unlink(patchFile).catch(() => {
        /* best-effort cleanup */
      });
    }
  }
}
