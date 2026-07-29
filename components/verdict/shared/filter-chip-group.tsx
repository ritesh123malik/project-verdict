"use client";

import * as React from "react";

export interface FilterChipOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterChipGroupProps {
  label: string;
  options: FilterChipOption[];
  selectedValue: string;
  onChange: (value: string) => void;
  className?: string;
}

export function FilterChipGroup({
  label,
  options,
  selectedValue,
  onChange,
  className = "",
}: FilterChipGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex flex-wrap items-center gap-xs font-ui ${className}`}
    >
      {options.map((option) => {
        const isActive = selectedValue === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={`h-[40px] px-md rounded-full border text-button-md transition-colors focus:outline-none focus:ring-1 focus:ring-ink flex items-center gap-xs ${
              isActive
                ? "bg-ink text-on-primary border-ink font-medium"
                : "bg-canvas text-ink border-hairline hover:border-ink font-normal"
            }`}
          >
            <span>{option.label}</span>
            {typeof option.count === "number" && (
              <span
                className={`text-caption-sm font-mono ${
                  isActive ? "text-on-primary opacity-80" : "text-mute"
                }`}
              >
                ({option.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
