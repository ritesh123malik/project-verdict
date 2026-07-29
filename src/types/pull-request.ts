/**
 * ParsedPullRequest is the strictly typed domain object representing a GitHub Pull Request.
 * It serves as an adapter layer to isolate downstream agents from raw GitHub API responses,
 * ensuring that if GitHub's API shape changes, only the parser needs to be updated.
 */
export interface ParsedPullRequest {
  /** The repository owner (e.g. "octocat") */
  repoOwner: string;
  /** The repository name (e.g. "Hello-World") */
  repoName: string;
  /** The PR number (e.g. 1347) */
  number: number;
  /** The title of the PR */
  title: string;
  /** The markdown body description of the PR */
  body: string | null;
  /** The username of the author who opened the PR */
  authorLogin: string;
  /** The full Git commit SHA of the head branch (the changes) */
  headSha: string;
  /** The full Git commit SHA of the base branch (the target) */
  baseSha: string;
  /** A list of all commit messages contained in this PR */
  commitMessages: string[];
  /** A list of file paths that were changed, added, or deleted */
  filesChanged: string[];
}
