import { Octokit } from "@octokit/rest";

import { ParsedPullRequest } from "@/src/types/pull-request";
import { ExternalServiceError } from "@/src/lib/errors";

/**
 * Fetches and parses a Pull Request from GitHub into our standard normalized domain object.
 * This is the ONLY module that should know the exact shape of GitHub's REST API for PRs.
 *
 * @param octokit Authenticated Octokit client
 * @param repoOwner The repository owner (e.g. "octocat")
 * @param repoName The repository name (e.g. "Hello-World")
 * @param prNumber The Pull Request number
 * @returns ParsedPullRequest strictly typed domain object
 */
export async function fetchAndParsePullRequest(
  octokit: Octokit,
  repoOwner: string,
  repoName: string,
  prNumber: number,
): Promise<ParsedPullRequest> {
  try {
    // 1. Fetch the main PR details
    const { data: prData } = await octokit.rest.pulls.get({
      owner: repoOwner,
      repo: repoName,
      pull_number: prNumber,
    });

    // 2. Fetch the commits (to extract messages)
    // We paginate to ensure we get all commit messages, but for large PRs we might bound this.
    // For now, we take up to 100 commits (the max per page).
    const { data: commitsData } = await octokit.rest.pulls.listCommits({
      owner: repoOwner,
      repo: repoName,
      pull_number: prNumber,
      per_page: 100,
    });

    const commitMessages = commitsData.map((commit) => commit.commit.message);

    // 3. Fetch the files changed (just paths for now, full diffs handled by diff-parser)
    const { data: filesData } = await octokit.rest.pulls.listFiles({
      owner: repoOwner,
      repo: repoName,
      pull_number: prNumber,
      per_page: 100, // Might need pagination for massive PRs later
    });

    const filesChanged = filesData.map((file) => file.filename);

    // Construct and return the normalized domain object
    return {
      repoOwner,
      repoName,
      number: prData.number,
      title: prData.title,
      body: prData.body,
      authorLogin: prData.user.login,
      headSha: prData.head.sha,
      baseSha: prData.base.sha,
      commitMessages,
      filesChanged,
    };
  } catch (error: unknown) {
    // Isolate GitHub errors from the rest of the application

    // Check for rate limit explicitly
    const rateLimitRemaining = error.response?.headers?.["x-ratelimit-remaining"];
    if (error.status === 403 && rateLimitRemaining === "0") {
      const resetTime = error.response?.headers?.["x-ratelimit-reset"];
      throw new ExternalServiceError(
        `GitHub API rate limit exceeded. Resets at ${resetTime}`,
        error,
      );
    }

    // Check for Access Denied / Not Found
    // (If the repo is private and the App lacks access, it returns 404. If lack permissions, 403).
    if (error.status === 404 || error.status === 403) {
      throw new ExternalServiceError(
        `Access denied or repository not found for ${repoOwner}/${repoName}#${prNumber}`,
        error,
      );
    }

    // Generic fallback for other GitHub API errors
    throw new ExternalServiceError(`Failed to fetch PR from GitHub: ${error.message}`, error);
  }
}
