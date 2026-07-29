"use client";

import * as React from "react";

import { Button } from "@/components/verdict/button";
import { EmptyState } from "@/components/verdict/shared/empty-state";
import { ErrorState } from "@/components/verdict/shared/error-state";

export interface RepoItem {
  id: string;
  fullName: string;
  name: string;
  owner: string;
}

interface ConnectedReposListProps {
  initialRepositories: RepoItem[];
}

export function ConnectedReposList({ initialRepositories }: ConnectedReposListProps) {
  const [repositories, setRepositories] = React.useState<RepoItem[]>(initialRepositories);
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleDisconnect = async (repo: RepoItem) => {
    if (
      !confirm(
        `Are you sure you want to disconnect ${repo.fullName}? Future webhooks for this repository will be ignored.`,
      )
    ) {
      return;
    }

    setLoadingId(repo.id);
    const previous = [...repositories];
    setErrorMsg(null);

    // Optimistic state removal
    setRepositories((prev) => prev.filter((r) => r.id !== repo.id));

    try {
      const res = await fetch(`/api/user/repositories/${repo.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to disconnect repository");
      }
    } catch {
      // Rollback on failure
      setRepositories(previous);
      setErrorMsg(`Could not disconnect ${repo.fullName}. Please try again.`);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs flex items-center justify-between">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          CONNECTED GITHUB REPOSITORIES ({repositories.length})
        </h2>
      </div>

      {/* Disconnect error inline */}
      {errorMsg && (
        <ErrorState
          title="Disconnect Failed"
          message={errorMsg}
          onRetry={() => setErrorMsg(null)}
          variant="inline"
        />
      )}

      {repositories.length === 0 ? (
        <EmptyState
          icon="📦"
          heading="No Repositories Connected"
          body="Connect a GitHub repository to start running automated pipeline evaluations."
          ctaLabel="Browse Repositories"
          ctaHref="/repositories"
        />
      ) : (
        <div className="space-y-sm">
          {repositories.map((repo) => (
            <div
              key={repo.id}
              className="bg-soft-cloud p-lg border border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-md"
            >
              <div>
                <div className="text-body-strong font-heading text-ink text-[16px]">
                  {repo.fullName}
                </div>
                <div className="text-caption-sm text-mute font-mono">
                  Owner: {repo.owner} &bull; ID: {repo.id}
                </div>
              </div>

              <Button
                variant="secondary"
                disabled={loadingId === repo.id}
                onClick={() => handleDisconnect(repo)}
                className="h-[36px] py-[6px] px-[16px] text-button-sm font-ui rounded-lg shrink-0 cursor-pointer"
              >
                {loadingId === repo.id ? "Disconnecting..." : "Disconnect Repository"}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
