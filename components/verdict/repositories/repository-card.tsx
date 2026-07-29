import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/verdict/card";
import { Button } from "@/components/verdict/button";

export interface RepositoryItem {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  pullRequestCount: number;
  totalPipelineRuns: number;
  latestTrustScore: number | null;
  latestRunStatus: string | null;
  latestPrNumber: number | null;
}

interface RepositoryCardProps {
  repo: RepositoryItem;
}

export function RepositoryCard({ repo }: RepositoryCardProps) {
  const isVerified = repo.totalPipelineRuns > 0 && typeof repo.latestTrustScore === "number";

  let badgeVariant: "success" | "sale" | "info" | "outline" = "outline";
  if (isVerified) {
    if (repo.latestTrustScore! >= 80) badgeVariant = "success";
    else if (repo.latestTrustScore! < 50) badgeVariant = "sale";
    else badgeVariant = "info";
  }

  return (
    <Card className="bg-soft-cloud p-lg border border-hairline rounded-none shadow-none h-full flex flex-col justify-between group hover:border-ink transition-colors min-h-[220px]">
      <div>
        {/* Top Header: Owner & Verification Status */}
        <div className="flex items-center justify-between mb-sm">
          <span className="text-caption-sm text-mute font-body uppercase tracking-wider">
            {repo.owner}
          </span>
          {isVerified ? (
            <Badge variant={badgeVariant} className="text-[11px] px-[8px] py-[2px] font-ui">
              {repo.latestTrustScore}/100
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[11px] px-[8px] py-[2px] text-mute font-ui bg-canvas"
            >
              Not yet verified
            </Badge>
          )}
        </div>

        {/* Repository Name & Metadata */}
        <CardHeader className="p-0 space-y-xs mb-md">
          <CardTitle
            className="text-heading-md font-heading text-ink group-hover:underline truncate"
            title={repo.name}
          >
            {repo.name}
          </CardTitle>
          <CardDescription className="text-caption-md text-charcoal font-body flex items-center gap-md">
            <span>{repo.pullRequestCount} PRs</span>
            <span>&bull;</span>
            <span>{repo.totalPipelineRuns} Verification Runs</span>
          </CardDescription>
        </CardHeader>
      </div>

      {/* Footer CTA Actions */}
      <CardFooter className="p-0 border-t border-hairline-soft pt-sm flex items-center justify-between">
        <span className="text-caption-sm text-mute font-ui">
          {repo.latestRunStatus ? `Last: ${repo.latestRunStatus}` : "No runs"}
        </span>
        <Link
          href={
            repo.latestPrNumber
              ? `/repositories/${encodeURIComponent(repo.fullName)}/pr/${repo.latestPrNumber}`
              : `/repositories`
          }
        >
          <Button
            variant="outline"
            className="h-[36px] py-[6px] px-[16px] text-caption-md rounded-lg hover:bg-ink hover:text-on-primary"
          >
            {repo.latestPrNumber ? "View Latest PR" : "Browse"}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
