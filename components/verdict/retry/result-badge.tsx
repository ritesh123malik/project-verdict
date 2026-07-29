import { Badge } from "@/components/verdict/badge";

interface ResultBadgeProps {
  status: string;
  applied?: boolean;
}

export function ResultBadge({ status, applied = true }: ResultBadgeProps) {
  const s = status.toLowerCase();

  if (!applied || s === "infra_failure_excluded" || s.includes("infra")) {
    return (
      <Badge
        variant="outline"
        className="uppercase text-[11px] bg-canvas text-mute border-hairline font-ui"
      >
        Infra Failure Excluded
      </Badge>
    );
  }

  if (s === "confirmed") {
    return (
      <Badge variant="success" className="uppercase text-[11px] font-ui">
        Confirmed on Retry
      </Badge>
    );
  }

  return (
    <Badge variant="sale" className="uppercase text-[11px] font-ui">
      Still Contradicted
    </Badge>
  );
}
