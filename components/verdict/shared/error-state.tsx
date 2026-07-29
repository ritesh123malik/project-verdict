"use client";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  /** "page" = full-page block; "inline" = compact card-level error */
  variant?: "page" | "inline";
}

export function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  variant = "inline",
}: ErrorStateProps) {
  const isPage = variant === "page";

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`bg-canvas border border-sale flex flex-col items-start gap-sm font-body ${
        isPage ? "p-[48px] md:p-[64px]" : "p-lg"
      }`}
    >
      {/* Error icon — a simple X mark, no emoji per DESIGN.md visual restraint */}
      <div
        className={`flex items-center justify-center rounded-full bg-soft-cloud border border-hairline ${
          isPage ? "w-[48px] h-[48px] text-[22px]" : "w-[32px] h-[32px] text-[14px]"
        }`}
        aria-hidden="true"
      >
        <svg
          width={isPage ? 22 : 14}
          height={isPage ? 22 : 14}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-sale"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </div>

      <div className="space-y-[4px]">
        <p
          className={`font-heading text-ink uppercase tracking-tight ${isPage ? "text-heading-md" : "text-body-strong"}`}
        >
          {title}
        </p>
        <p className={`text-mute ${isPage ? "text-body-md" : "text-caption-md"}`}>{message}</p>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-xs h-[36px] py-[6px] px-[16px] border border-ink text-ink font-ui text-button-sm rounded-lg hover:bg-soft-cloud transition-colors focus:outline-none focus:ring-1 focus:ring-ink"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
