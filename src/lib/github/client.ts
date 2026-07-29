import { Octokit } from "@octokit/rest";

import { getSession } from "@/lib/auth/session";
import { logger } from "@/lib/logger";

/**
 * Creates an authenticated GitHub API client for the currently logged-in user.
 *
 * IMPORTANT: It uses the `provider_token` from the Supabase session.
 * Supabase handles the JWT refresh, but if the underlying GitHub provider token
 * expires, the application needs to detect the 401 and potentially trigger a re-auth
 * or use the `provider_refresh_token`.
 */
export async function getGitHubClient() {
  const { session } = await getSession();

  if (!session) {
    throw new Error("No active session. Cannot create GitHub client.");
  }

  // Supabase stores the OAuth provider token in the session object.
  // Note: For persistent background jobs, this architecture would need a secure database
  // store for the provider token, but for synchronous user actions, the session token is used.
  const providerToken = session.provider_token;

  if (!providerToken) {
    throw new Error("No GitHub provider token found in session. Please re-authenticate.");
  }

  const octokit = new Octokit({
    auth: providerToken,
    // A hook to handle token expiry. If GitHub throws a 401 Unauthorized, we can
    // attempt to refresh the token using the provider_refresh_token if available.
    request: {
      hook: async (request: unknown, options: unknown) => {
        try {
          return await request(options);
        } catch (error: unknown) {
          if (error.status === 401) {
            logger.error(
              "github-client",
              "GitHub token expired or revoked. User must re-authenticate.",
              error,
            );
            // Note: Implementing an automatic background refresh against GitHub's OAuth endpoint
            // requires securely storing the GITHUB_CLIENT_ID and SECRET and executing the refresh
            // grant. For this architecture, we surface the error so the UI can redirect to /login.
          }
          throw error;
        }
      },
    },
  });

  return octokit;
}
