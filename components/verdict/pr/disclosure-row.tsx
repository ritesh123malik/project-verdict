"use client";

import * as React from "react";

interface DisclosureRowProps {
  id: string;
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function DisclosureRow({
  id,
  title,
  count,
  defaultOpen = false,
  children,
}: DisclosureRowProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const contentId = `disclosure-content-${id}`;
  const buttonId = `disclosure-button-${id}`;

  const toggleOpen = () => setIsOpen((prev) => !prev);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleOpen();
    }
  };

  return (
    <div className="border-b border-hairline font-ui">
      {/* Header Button / Trigger */}
      <button
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className="w-full py-xl flex items-center justify-between text-left focus:outline-none focus:ring-1 focus:ring-ink group cursor-pointer select-none"
      >
        <span className="text-body-strong font-body text-ink text-[18px] group-hover:underline">
          {title} {typeof count === "number" && <span className="text-mute">({count})</span>}
        </span>
        <span
          className={`text-heading-md text-ink transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          &#9662;
        </span>
      </button>

      {/* Accordion Expanded Region */}
      {isOpen && (
        <div
          id={contentId}
          role="region"
          aria-labelledby={buttonId}
          className="pb-xl pt-xs animate-fadeIn"
        >
          {children}
        </div>
      )}
    </div>
  );
}
