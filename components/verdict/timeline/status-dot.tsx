interface StatusDotProps {
  status: "completed" | "active" | "failed";
}

export function StatusDot({ status }: StatusDotProps) {
  if (status === "completed") {
    return (
      <div className="w-[12px] h-[12px] rounded-full bg-ink border-2 border-canvas shrink-0" />
    );
  }

  if (status === "failed") {
    return (
      <div className="w-[12px] h-[12px] rounded-full bg-sale border-2 border-canvas shrink-0" />
    );
  }

  // Active state: Concentric ring with live pulse (swatch-dot-active convention)
  return (
    <div className="w-[16px] h-[16px] rounded-full border-2 border-ink bg-canvas flex items-center justify-center shrink-0">
      <span className="w-[6px] h-[6px] rounded-full bg-ink animate-ping" />
    </div>
  );
}
