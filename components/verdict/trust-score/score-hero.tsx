import { ShareLinkButton } from "./share-link-button";

interface ScoreHeroProps {
  score: number;
  verdictMix: string;
  repoFullName: string;
  prNumber: number;
}

export function ScoreHero({ score, verdictMix, repoFullName, prNumber }: ScoreHeroProps) {
  let scoreColorClass = "text-info";
  if (score >= 80) scoreColorClass = "text-success";
  else if (score < 50) scoreColorClass = "text-sale";

  return (
    <div className="bg-soft-cloud p-[48px] md:p-[64px] border border-hairline rounded-none flex flex-col md:flex-row items-start md:items-center justify-between gap-section select-none">
      {/* Left Column: Title & Hero Numeral */}
      <div className="space-y-md max-w-[720px]">
        <div className="text-caption-sm text-mute uppercase font-ui tracking-wider">
          Trust Score Breakdown &bull; {repoFullName} PR #{prNumber}
        </div>

        {/* Hero Numeral with ARIA accessible label */}
        <div
          tabIndex={0}
          aria-label={`Trust score: ${score} out of 100`}
          className="flex items-baseline gap-xs focus:outline-none"
        >
          <span
            className={`text-[80px] sm:text-[96px] font-medium font-display-campaign leading-none tracking-tight ${scoreColorClass}`}
          >
            {score}
          </span>
          <span className="text-[32px] font-heading font-medium text-mute">/100</span>
        </div>

        {/* Verdict Mix Subtitle */}
        <p className="text-body-md text-charcoal font-body leading-[1.5]">{verdictMix}</p>
      </div>

      {/* Right Column: Share CTA */}
      <div className="shrink-0">
        <ShareLinkButton />
      </div>
    </div>
  );
}
