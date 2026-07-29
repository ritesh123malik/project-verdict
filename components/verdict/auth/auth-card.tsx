"use client";

import { useSearchParams } from "next/navigation";

import { GitHubSignInButton } from "./github-sign-in-button";
import { AuthErrorMessage } from "./auth-error-message";

export function AuthCard() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");

  return (
    <div className="bg-soft-cloud p-[48px] md:p-[64px] border border-hairline max-w-[560px] w-full shadow-none rounded-none space-y-xl">
      {/* Header Block */}
      <div className="space-y-sm">
        <div className="text-caption-sm text-mute uppercase font-ui tracking-wider">
          Verdict Platform Sign-In
        </div>
        <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
          CONNECT YOUR REPOSITORY
        </h1>
        <p className="text-body-md text-mute font-body leading-[1.5]">
          Sign in with your GitHub account to authorize autonomous pull request evaluation, evidence
          collection, and trust scoring.
        </p>
      </div>

      {/* Error Message Display */}
      <AuthErrorMessage errorCode={errorCode} />

      {/* GitHub Sign-In Button */}
      <div className="pt-md">
        <GitHubSignInButton />
      </div>

      {/* Footer Utility Note */}
      <div className="pt-md border-t border-hairline-soft text-caption-sm text-mute font-ui">
        By connecting, you grant Verdict read-only access to PR diffs & status postback
        capabilities.
      </div>
    </div>
  );
}
