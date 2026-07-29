import Link from "next/link";

interface EmptyStateProps {
  icon?: string;
  heading: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
  /** "page" = full centred block; "inline" = compact card-level */
  variant?: "page" | "inline";
}

export function EmptyState({
  icon,
  heading,
  body,
  ctaLabel,
  ctaHref,
  onCtaClick,
  variant = "inline",
}: EmptyStateProps) {
  const isPage = variant === "page";

  return (
    // Not role="alert" — empty state is a calm, normal content state
    <div
      className={`bg-soft-cloud border border-hairline flex flex-col items-center justify-center text-center gap-md font-body ${
        isPage ? "p-[64px] md:p-[96px]" : "p-xl"
      }`}
    >
      {/* Icon slot — a text emoji or SVG placeholder */}
      {icon && (
        <div
          className={`flex items-center justify-center rounded-full bg-canvas border border-hairline ${
            isPage ? "w-[56px] h-[56px] text-[24px]" : "w-[40px] h-[40px] text-[18px]"
          }`}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}

      {/* Heading */}
      <p
        className={`font-heading text-ink uppercase tracking-tight ${isPage ? "text-heading-md" : "text-body-strong"}`}
      >
        {heading}
      </p>

      {/* Body text */}
      {body && (
        <p className={`text-mute max-w-[420px] ${isPage ? "text-body-md" : "text-caption-md"}`}>
          {body}
        </p>
      )}

      {/* CTA — link or button */}
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="h-[44px] py-[10px] px-[24px] bg-ink text-on-primary font-ui text-button-md rounded-lg hover:opacity-80 transition-opacity focus:outline-none focus:ring-1 focus:ring-ink inline-flex items-center"
        >
          {ctaLabel}
        </Link>
      )}

      {ctaLabel && onCtaClick && !ctaHref && (
        <button
          type="button"
          onClick={onCtaClick}
          className="h-[44px] py-[10px] px-[24px] bg-ink text-on-primary font-ui text-button-md rounded-lg hover:opacity-80 transition-opacity focus:outline-none focus:ring-1 focus:ring-ink"
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
}
