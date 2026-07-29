import { VerdictBadge } from "./verdict-badge";

import { Badge } from "@/components/verdict/badge";

interface ClaimHeaderProps {
  claimText: string;
  category: string;
  confidence: number;
  verdict?: string | null;
  prNumber: number;
  repoFullName: string;
}

export function ClaimHeader({
  claimText,
  category,
  confidence,
  verdict,
  prNumber,
  repoFullName,
}: ClaimHeaderProps) {
  return (
    <div className="bg-soft-cloud p-[32px] md:p-[48px] border border-hairline rounded-none space-y-lg select-none">
      {/* Top Meta Strip */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm">
        <div className="text-caption-md text-mute font-body flex items-center gap-xs">
          <span>{repoFullName}</span>
          <span>&bull;</span>
          <span>PR #{prNumber}</span>
          <span>&bull;</span>
          <span>Extraction Confidence: {(confidence * 100).toFixed(0)}%</span>
        </div>
        <VerdictBadge verdict={verdict} />
      </div>

      {/* Category Badge & Claim Headline */}
      <div className="space-y-sm">
        <Badge
          variant="outline"
          className="uppercase text-[11px] bg-canvas text-ink px-sm py-[2px] font-ui"
        >
          Category: {category}
        </Badge>
        <h1 className="text-heading-lg md:text-[28px] font-heading text-ink leading-normal">
          &ldquo;{claimText}&rdquo;
        </h1>
      </div>
    </div>
  );
}
