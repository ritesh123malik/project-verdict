"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // We log to the browser console here, as the server already logged the error
    // before throwing it to the client boundary, or it's a pure client render error.
    console.error("Global boundary caught error:", error);
  }, [error]);

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-[var(--background)] text-[var(--foreground)]"
      role="alert"
    >
      <div className="max-w-md w-full space-y-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Something went wrong</h1>
        <p className="text-muted-foreground">
          An unexpected error occurred. We have been notified and are looking into it.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground font-mono">Error ID: {error.digest}</p>
        )}
        <div className="pt-4">
          <Button onClick={() => reset()}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
