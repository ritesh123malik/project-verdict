import Link from "next/link";

import { PipelineStatusIndicator } from "./pipeline-status-indicator";

import { Badge } from "@/components/verdict/badge";

interface PRHeaderProps {
  pipelineRunId: string;
  prNumber: number;
  prTitle: string;
  authorLogin: string;
  headSha?: string | null;
  repoFullName: string;
  status: string;
  trustScore?: number | null;
}

export function PRHeader({
  pipelineRunId,
  prNumber,
  prTitle,
  authorLogin,
  headSha,
  repoFullName,
  status,
  trustScore,
}: PRHeaderProps) {
  let scoreVariant: "success" | "sale" | "info" | "outline" = "outline";
  if (typeof trustScore === "number") {
    if (trustScore >= 80) scoreVariant = "success";
    else if (trustScore < 50) scoreVariant = "sale";
    else scoreVariant = "info";
  }

  return (
    <div className="bg-soft-cloud p-[32px] md:p-[48px] border border-hairline rounded-none space-y-lg select-none">
      {/* Top Meta Strip */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm">
        <div className="text-caption-md text-mute font-body flex items-center gap-xs">
          <span>{repoFullName}</span>
          <span>&bull;</span>
          <span>PR #{prNumber}</span>
          <span>&bull;</span>
          <span>Author: @{authorLogin}</span>
          {headSha && (
            <>
              <span>&bull;</span>
              <span className="font-mono text-caption-sm">{headSha.substring(0, 7)}</span>
            </>
          )}
        </div>
        <PipelineStatusIndicator status={status} />
      </div>

      {/* Main PR Title & Trust Score Hero Badge */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-section">
        <div className="space-y-xs max-w-[800px]">
          <h1 className="text-heading-xl md:text-[36px] font-heading text-ink leading-tight">
            #{prNumber} {prTitle}
          </h1>
        </div>

        {/* Prominent Trust Score Badge (Links to Prompt 50 Trust Score viewer) */}
        {typeof trustScore === "number" ? (
          <Link
            href={`/dashboard/runs/${pipelineRunId}/trust-score`}
            className="group flex flex-col items-center justify-center bg-canvas p-lg border border-hairline hover:border-ink transition-colors text-center shrink-0 min-w-[140px]"
          >
            <span className="text-caption-sm font-body text-mute uppercase tracking-wider mb-[2px]">
              Trust Score
            </span>
            <Badge
              variant={scoreVariant}
              className="text-heading-xl font-heading py-[4px] px-md text-[32px] leading-none my-xs"
            >
              {trustScore}
            </Badge>
            <span className="text-caption-sm text-ink group-hover:underline font-ui">
              View Breakdown &rarr;
            </span>
          </Link>
        ) : (
          <div className="bg-canvas p-lg border border-hairline text-center shrink-0 min-w-[140px]">
            <span className="text-caption-sm font-body text-mute uppercase tracking-wider">
              Trust Score
            </span>
            <div className="text-body-strong text-mute font-body my-xs">Pending</div>
          </div>
        )}
      </div>
    </div>
  );
}
