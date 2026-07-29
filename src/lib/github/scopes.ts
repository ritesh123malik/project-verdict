/**
 * GitHub OAuth Scopes for Verdict
 *
 * We adhere strictly to the principle of least privilege.
 * We do not request broad `repo` access if we only need public data, but for private
 * repos, GitHub's classic OAuth requires `repo`. If migrating to GitHub App
 * fine-grained user-to-server tokens, these translate to specific repository permissions.
 *
 * For Supabase GitHub OAuth (classic OAuth fallback), we request the following:
 */

export const GITHUB_OAUTH_SCOPES = [
  // Justification: Required to read PR contents, files, and diffs for the AI analysis stage.
  // Note: For GitHub Apps, this maps to `pull_requests:read` and `contents:read`.
  "repo",

  // Justification: Required to fetch the user's email address to create a complete User profile.
  "user:email",

  // Justification: Required to post the TrustScore verdict and verification run statuses back to the PR.
  // Note: For GitHub Apps, this maps to `statuses:write` and `pull_requests:write` (for comments).
  // (In classic OAuth, 'repo' covers this, but we list intent explicitly).
] as const;

/**
 * Returns a space-separated string of scopes to pass to Supabase auth.signInWithOAuth()
 */
export const getGitHubScopesString = () => GITHUB_OAUTH_SCOPES.join(" ");
