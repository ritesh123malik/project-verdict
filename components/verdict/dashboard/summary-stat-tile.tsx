import * as React from "react";

import { Card } from "@/components/verdict/card";

interface SummaryStatTileProps {
  label: string;
  value: string | number;
  description?: string;
  badgeText?: string;
}

export function SummaryStatTile({ label, value, description, badgeText }: SummaryStatTileProps) {
  return (
    <Card className="bg-soft-cloud p-xl border border-hairline rounded-none shadow-none flex flex-col justify-between min-h-[160px]">
      <div>
        <div className="flex items-center justify-between mb-sm">
          <span className="text-caption-md font-body text-mute uppercase tracking-wider">
            {label}
          </span>
          {badgeText && (
            <span className="text-caption-sm bg-canvas border border-hairline px-sm py-[2px] rounded-lg text-ink font-ui">
              {badgeText}
            </span>
          )}
        </div>
        <div className="text-[32px] font-medium text-ink font-heading leading-tight my-xs">
          {value}
        </div>
      </div>
      {description && (
        <div className="text-caption-sm text-charcoal font-body mt-xs">{description}</div>
      )}
    </Card>
  );
}
