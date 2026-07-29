interface LoadingStateProps {
  /** Visual shape to match the content being loaded */
  variant?: "card" | "table" | "text" | "hero" | "inline";
  /** Number of skeleton rows/cards to render */
  rows?: number;
  label?: string;
}

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`bg-soft-cloud ${className}`} aria-hidden="true" />;
}

function CardSkeleton() {
  return (
    <div className="bg-canvas border border-hairline p-lg space-y-sm">
      <SkeletonBlock className="h-[20px] w-3/4" />
      <SkeletonBlock className="h-[14px] w-full" />
      <SkeletonBlock className="h-[14px] w-2/3" />
      <div className="pt-xs flex gap-sm">
        <SkeletonBlock className="h-[32px] w-[80px]" />
        <SkeletonBlock className="h-[32px] w-[80px]" />
      </div>
    </div>
  );
}

function TableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="bg-canvas border border-hairline">
      <div className="border-b border-hairline bg-soft-cloud px-lg py-sm">
        <SkeletonBlock className="h-[12px] w-1/3" />
      </div>
      <div className="divide-y divide-hairline-soft">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-lg py-md flex items-center gap-md">
            <SkeletonBlock className="h-[14px] w-1/4" />
            <SkeletonBlock className="h-[14px] w-1/3" />
            <SkeletonBlock className="h-[14px] w-1/5 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TextSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-sm">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBlock key={i} className={`h-[14px] ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div className="bg-canvas border border-hairline p-[48px] space-y-md">
      <SkeletonBlock className="h-[96px] w-[140px] mx-auto" />
      <SkeletonBlock className="h-[20px] w-1/2 mx-auto" />
      <SkeletonBlock className="h-[14px] w-2/3 mx-auto" />
    </div>
  );
}

function InlineSkeleton() {
  return <SkeletonBlock className="h-[14px] w-[120px] inline-block" />;
}

export function LoadingState({
  variant = "card",
  rows = 3,
  label = "Loading content…",
}: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} aria-busy="true" className="w-full">
      <span className="sr-only">{label}</span>

      {variant === "card" && (
        <div className="space-y-md">
          {Array.from({ length: rows }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {variant === "table" && <TableSkeleton rows={rows} />}

      {variant === "text" && <TextSkeleton rows={rows} />}

      {variant === "hero" && <HeroSkeleton />}

      {variant === "inline" && <InlineSkeleton />}
    </div>
  );
}
