import { Octokit } from "@octokit/rest";
import parseDiff from "parse-diff";

import { ParsedDiff, FileDiff, Hunk } from "@/src/types/diff";
import { DiffTooLargeError, ExternalServiceError, MalformedDiffError } from "@/src/lib/errors";

// Hard cap: 3MB
const MAX_DIFF_SIZE_BYTES = 3 * 1024 * 1024;

export async function fetchAndParseDiff(
  octokit: Octokit,
  repoOwner: string,
  repoName: string,
  prNumber: number,
): Promise<ParsedDiff> {
  let rawDiff: string;
  try {
    const response = await octokit.rest.pulls.get({
      owner: repoOwner,
      repo: repoName,
      pull_number: prNumber,
      mediaType: {
        format: "diff",
      },
    });
    // octokit typings say data is an object, but when format='diff', it's a string
    rawDiff = response.data as unknown as string;
  } catch (error: unknown) {
    if (error.status === 404 || error.status === 403) {
      throw new ExternalServiceError(
        `Failed to fetch diff: Access denied or repository not found.`,
        error,
      );
    }
    throw new ExternalServiceError(
      `Failed to fetch diff for PR #${prNumber}: ${error.message}`,
      error,
    );
  }

  // Enforce size cap before allocating more memory parsing
  if (Buffer.byteLength(rawDiff, "utf8") > MAX_DIFF_SIZE_BYTES) {
    throw new DiffTooLargeError(
      `Diff exceeds maximum allowed size of ${MAX_DIFF_SIZE_BYTES} bytes.`,
    );
  }

  let parsedFiles: parseDiff.File[];
  try {
    parsedFiles = parseDiff(rawDiff);
  } catch (error: unknown) {
    throw new MalformedDiffError(
      `parse-diff failed to parse the diff format: ${error.message}`,
      error,
    );
  }

  // Transform to our domain representation
  const parsedDiff: ParsedDiff = parsedFiles.map((file) => {
    // Determine path
    // parse-diff normally strips the "a/" and "b/" prefixes
    // If it's a new file, `from` is /dev/null and `to` is the path.
    // If deleted, `to` is /dev/null and `from` is the path.
    let path = file.to !== "/dev/null" && file.to ? file.to : file.from!;
    let previousPath: string | undefined;

    // Determine status
    let status: FileDiff["status"] = "modified";
    if (file.new) {
      status = "added";
    } else if (file.deleted) {
      status = "deleted";
      path = file.from!;
    } else if (
      file.from &&
      file.to &&
      file.from !== file.to &&
      file.from !== "/dev/null" &&
      file.to !== "/dev/null"
    ) {
      status = "renamed";
      previousPath = file.from;
    }

    // Binary file check
    // Unified diffs represent binary changes usually as:
    // "Binary files a/img.png and b/img.png differ"
    // parse-diff might parse this as 0 chunks. We can also explicitly check rawDiff for the exact text if we want,
    // but a 0-chunk modified file with no additions/deletions usually implies binary if it wasn't just a chmod.
    // A more explicit check:
    const isBinary =
      file.chunks.length === 0 &&
      (rawDiff.includes(`Binary files a/${file.from} and b/${file.to} differ`) ||
        rawDiff.includes(`Binary files a/${path} and b/${path} differ`));

    if (isBinary) {
      status = "binary";
    }

    const hunks: Hunk[] = file.chunks.map((chunk) => ({
      oldStart: chunk.oldStart,
      oldLines: chunk.oldLines,
      newStart: chunk.newStart,
      newLines: chunk.newLines,
      content: chunk.content,
    }));

    const fileDiff: FileDiff = {
      path,
      status,
      additions: file.additions,
      deletions: file.deletions,
      hunks,
    };

    if (previousPath) {
      fileDiff.previousPath = previousPath;
    }

    return fileDiff;
  });

  return parsedDiff;
}
