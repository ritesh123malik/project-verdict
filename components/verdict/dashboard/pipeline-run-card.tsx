import Link from "next/link";

import { Badge } from "@/components/verdict/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/verdict/card";

export interface PipelineRunItem {
  id: string;
  status: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
  trustScore?: {
    score: number;
  } | null;
  pullRequest: {
    number: number;
    title: string;
    repository: {
      owner: string;
      name: string;
      fullName: string;
    };
  };
}

interface PipelineRunCardProps {
  run: PipelineRunItem;
}

export function PipelineRunCard({ run }: PipelineRunCardProps) {
  const repoFullName =
    run.pullRequest.repository.fullName ||
    `${run.pullRequest.repository.owner}/${run.pullRequest.repository.name}`;
  const prTitle = run.pullRequest.title;
  const prNumber = run.pullRequest.number;
  const score = run.trustScore?.score;

  // Format status badge
  let badgeVariant: "success" | "sale" | "info" | "outline" = "outline";
  const normalizedStatus = run.status.toLowerCase();
  if (normalizedStatus === "completed" || normalizedStatus === "confirmed") {
    badgeVariant = "success";
  } else if (normalizedStatus === "failed" || normalizedStatus === "contradicted") {
    badgeVariant = "sale";
  } else if (
    normalizedStatus === "evaluating" ||
    normalizedStatus === "retrying" ||
    normalizedStatus === "executing"
  ) {
    badgeVariant = "info";
  }

  const formattedDate = new Date(run.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Link
      href={`/repositories/${encodeURIComponent(repoFullName)}/pr/${prNumber}`}
      aria-label={`PR #${prNumber}: ${prTitle} in ${repoFullName}, Status: ${run.status}`}
      className="block group focus:outline-none focus:ring-2 focus:ring-ink"
    >
      <Card className="bg-soft-cloud p-lg border border-hairline rounded-none shadow-none h-full flex flex-col justify-between group-hover:border-ink transition-colors">
        <div>
          {/* Top Row: Repo & Status */}
          <div className="flex items-center justify-between mb-sm gap-xs">
            <span
              className="text-caption-sm text-mute font-body truncate max-w-[200px]"
              title={repoFullName}
            >
              {repoFullName}
            </span>
            <Badge variant={badgeVariant} className="uppercase text-[11px] px-[8px] py-[2px]">
              {run.status}
            </Badge>
          </div>

          {/* PR Title & Number */}
          <CardHeader className="p-0 space-y-xs mb-md">
            <CardTitle className="text-body-strong font-body text-ink line-clamp-2 group-hover:underline">
              #{prNumber} {prTitle}
            </CardTitle>
            <CardDescription className="text-caption-sm text-charcoal font-body">
              Triggered {formattedDate}
            </CardDescription>
          </CardHeader>
        </div>

        {/* Footer Row: Trust Score */}
        <CardFooter className="p-0 border-t border-hairline-soft pt-sm flex items-center justify-between">
          <span className="text-caption-md font-body text-mute">Trust Score</span>
          {typeof score === "number" ? (
            <div className="flex items-center gap-xs">
              <span className="text-heading-md font-heading text-ink font-bold">{score}</span>
              <span className="text-caption-sm text-mute">/100</span>
            </div>
          ) : (
            <span className="text-caption-sm text-mute italic">Pending</span>
          )}
        </CardFooter>
      </Card>
    </Link>
  );
}
