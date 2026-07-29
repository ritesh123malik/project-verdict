import { Badge } from "@/components/verdict/badge";

export function IsolationBadges() {
  return (
    <div className="flex flex-wrap items-center gap-xs font-ui">
      <Badge
        variant="outline"
        className="uppercase text-[11px] bg-canvas text-ink border-hairline px-xs py-[2px]"
      >
        No Network Access
      </Badge>
      <Badge
        variant="outline"
        className="uppercase text-[11px] bg-canvas text-ink border-hairline px-xs py-[2px]"
      >
        Fresh Container Isolation
      </Badge>
      <Badge
        variant="outline"
        className="uppercase text-[11px] bg-canvas text-ink border-hairline px-xs py-[2px]"
      >
        Resource Limited (512MB / 60s)
      </Badge>
      <Badge
        variant="outline"
        className="uppercase text-[11px] bg-canvas text-ink border-hairline px-xs py-[2px]"
      >
        Size-Capped Output (64KB)
      </Badge>
    </div>
  );
}
