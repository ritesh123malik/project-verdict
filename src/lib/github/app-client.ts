import { Octokit } from "@octokit/rest";
import { createAppAuth } from "@octokit/auth-app";

import { env } from "@/src/lib/env";
import { logger } from "@/src/lib/logger";

/**
 * Creates an Octokit client authenticated as a GitHub App Installation.
 * This is meant to be used by background queue workers that do not have access
 * to a user's session token.
 *
 * @param installationId The installation.id obtained from the webhook payload
 */
export function getAppClient(installationId: number): Octokit {
  if (!env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) {
    throw new Error("Missing GitHub App credentials in environment variables");
  }

  // Handle potentially escaped newlines in the private key from .env
  const privateKey = env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, "\n");

  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: env.GITHUB_APP_ID,
      privateKey,
      installationId,
    },
    log: {
      debug: (message: string) => logger.debug("octokit-app-client", message),
      info: (message: string) => logger.debug("octokit-app-client", message),
      warn: (message: string) => logger.warn("octokit-app-client", message),
      error: (message: string) => logger.error("octokit-app-client", message),
    },
  });
}
