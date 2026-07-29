import Link from "next/link";

export interface SearchResultItemData {
  id: string;
  type: "repository" | "pullRequest" | "claim";
  title: string;
  subtitle?: string;
  tag?: string;
  href: string;
}

interface SearchResultItemProps {
  item: SearchResultItemData;
  isFocused: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
  id: string;
}

export function SearchResultItem({
  item,
  isFocused,
  onSelect,
  onMouseEnter,
  id,
}: SearchResultItemProps) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={isFocused}
      href={item.href}
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`block px-md py-sm border-b border-hairline-soft transition-colors ${
        isFocused ? "bg-soft-cloud text-ink font-medium" : "hover:bg-soft-cloud text-ink"
      }`}
    >
      <div className="flex items-center justify-between gap-sm font-body">
        <div className="space-y-[2px] min-w-0 flex-1">
          <div className="flex items-center gap-xs">
            {item.tag && (
              <span className="text-caption-sm bg-canvas border border-hairline px-xs py-[1px] font-ui uppercase text-ink">
                {item.tag}
              </span>
            )}
            <span className="text-body-strong font-heading truncate text-ink">{item.title}</span>
          </div>
          {item.subtitle && (
            <p className="text-caption-sm text-mute truncate font-mono">{item.subtitle}</p>
          )}
        </div>

        <span className="text-caption-sm font-ui text-mute shrink-0 uppercase">Open &rarr;</span>
      </div>
    </Link>
  );
}
