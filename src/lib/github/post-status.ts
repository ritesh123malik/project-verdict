import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";

import { env } from "@/src/lib/env";
import { logger } from "@/src/lib/logger";

/**
 * Posts a Verdict trust-score summary back to a GitHub pull request.
 *
 * Uses the GitHub App installation token (narrow scope: checks write)
 * rather than a broad PAT. Fails gracefully — a failure here must never
 * block the scoring stage or crash the pipeline.
 */
export async function postTrustScoreToPR(opts: {
  owner: string;
  repo: string;
  pullNumber: number;
  sha: string;
  score: number;
  status: "scored" | "no_claims_to_verify";
  summary: string;
}): Promise<void> {
  try {
    // Step 1: Create an app-authenticated Octokit to get the installation ID
    const appOctokit = new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: env.GITHUB_APP_ID,
        privateKey: env.GITHUB_APP_PRIVATE_KEY,
      },
    });

    const { data: installation } = await appOctokit.request(
      "GET /repos/{owner}/{repo}/installation",
      { owner: opts.owner, repo: opts.repo },
    );

    // Step 2: Create an installation-scoped Octokit token
    const installationOctokit = new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: env.GITHUB_APP_ID,
        privateKey: env.GITHUB_APP_PRIVATE_KEY,
        installationId: installation.id,
      },
    });

    if (opts.status === "no_claims_to_verify") {
      await installationOctokit.request("POST /repos/{owner}/{repo}/check-runs", {
        owner: opts.owner,
        repo: opts.repo,
        name: "Verdict AI",
        head_sha: opts.sha,
        status: "completed",
        conclusion: "neutral",
        output: {
          title: "No verifiable claims found",
          summary:
            "This PR contained no code-level claims Verdict could extract and verify (e.g., a trivial version bump or documentation change).",
        },
      });
    } else {
      const conclusion = opts.score >= 80 ? "success" : opts.score >= 50 ? "neutral" : "failure";

      await installationOctokit.request("POST /repos/{owner}/{repo}/check-runs", {
        owner: opts.owner,
        repo: opts.repo,
        name: "Verdict AI",
        head_sha: opts.sha,
        status: "completed",
        conclusion,
        output: {
          title: `Trust Score: ${opts.score}/100`,
          summary: opts.summary,
        },
      });
    }

    logger.info(
      "post-status",
      `Posted trust score to ${opts.owner}/${opts.repo}#${opts.pullNumber}`,
    );
  } catch (err: unknown) {
    // Graceful degradation — log but never crash the pipeline
    logger.error("post-status", "Failed to post trust score to GitHub", {
      error: err.message,
      owner: opts.owner,
      repo: opts.repo,
      pullNumber: opts.pullNumber,
    });
  }
}
