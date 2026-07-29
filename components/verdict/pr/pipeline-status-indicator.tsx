import { Badge } from "@/components/verdict/badge";

interface PipelineStatusIndicatorProps {
  status: string;
}

export function PipelineStatusIndicator({ status }: PipelineStatusIndicatorProps) {
  const isTerminal = ["completed", "failed", "confirmed", "contradicted"].includes(
    status.toLowerCase(),
  );

  let variant: "success" | "sale" | "info" | "outline" = "info";
  if (["completed", "confirmed"].includes(status.toLowerCase())) {
    variant = "success";
  } else if (["failed", "contradicted"].includes(status.toLowerCase())) {
    variant = "sale";
  }

  return (
    <div className="flex items-center gap-sm font-ui">
      <Badge variant={variant} className="uppercase text-[12px] px-md py-[4px]">
        {status}
      </Badge>
      {!isTerminal && (
        <span className="flex items-center gap-xs text-caption-sm text-info font-body">
          <span className="w-[8px] h-[8px] rounded-full bg-info animate-ping inline-block" />
          <span>Processing pipeline stage...</span>
        </span>
      )}
    </div>
  );
}
