"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard boundary caught error:", error);
  }, [error]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8" role="alert">
      <Card className="max-w-md w-full border-destructive/20 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-destructive">Dashboard Error</CardTitle>
          <CardDescription>We couldn&apos;t load this section of the dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This might be a temporary issue with our connection or data processing. Please try
            reloading this view.
          </p>
          {error.digest && (
            <p className="mt-2 text-xs text-muted-foreground font-mono">Error ID: {error.digest}</p>
          )}
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            onClick={() => reset()}
            className="w-full border-destructive/20 hover:bg-destructive/10"
          >
            Reload Section
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
