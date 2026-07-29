import { Badge } from "@/components/verdict/badge";

interface VerdictBadgeProps {
  verdict?: string | null;
  className?: string;
}

export function VerdictBadge({ verdict, className }: VerdictBadgeProps) {
  const normalized = verdict?.toLowerCase() || "unverified";

  let variant: "success" | "sale" | "info" | "outline" = "outline";
  let label = "Unverified";

  if (normalized === "confirmed") {
    variant = "success";
    label = "Confirmed";
  } else if (normalized === "contradicted") {
    variant = "sale";
    label = "Contradicted";
  } else {
    variant = "outline";
    label = "Unverified";
  }

  return (
    <Badge
      variant={variant}
      className={`uppercase text-[12px] px-md py-[4px] font-ui tracking-wider ${className || ""}`}
    >
      {label}
    </Badge>
  );
}
