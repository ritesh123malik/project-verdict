"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

interface AuthErrorMessageProps {
  errorCode: string | null;
}

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: "GitHub sign-in request was cancelled or authorization was denied.",
  oauth_callback_failed: "Failed to complete authentication with GitHub. Please try again.",
  token_exchange_error: "Could not exchange authorization code with GitHub. Please try again.",
  session_creation_failed: "Unable to establish an authenticated user session.",
  default: "An error occurred during authentication. Please try again.",
};

export function AuthErrorMessage({ errorCode }: AuthErrorMessageProps) {
  const alertRef = React.useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();

  React.useEffect(() => {
    if (errorCode && alertRef.current) {
      alertRef.current.focus();
    }
  }, [errorCode]);

  if (!errorCode) return null;

  const message = ERROR_MESSAGES[errorCode] || ERROR_MESSAGES.default;
  const errorDescription = searchParams.get("error_description");

  return (
    <div
      ref={alertRef}
      role="alert"
      tabIndex={-1}
      className="bg-canvas border border-sale text-sale p-md text-body-md font-body rounded-none focus:outline-none focus:ring-1 focus:ring-sale my-md"
    >
      <div className="flex flex-col gap-sm">
        <div className="flex items-center gap-sm">
          <span className="font-bold text-sale">&#9888;</span>
          <span>{message}</span>
        </div>
        {errorDescription && (
          <div className="text-caption-sm text-sale/80 ml-[28px] break-words">
            Detail: {errorDescription}
          </div>
        )}
      </div>
    </div>
  );
}
