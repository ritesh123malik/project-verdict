"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

export type EvidenceTabId = "test-results" | "coverage" | "static-analysis" | "diff";

interface EvidenceTabsProps {
  activeTab: EvidenceTabId;
  onTabChange?: (tab: EvidenceTabId) => void;
}

const TABS: Array<{ id: EvidenceTabId; label: string }> = [
  { id: "test-results", label: "Test Results" },
  { id: "coverage", label: "Coverage" },
  { id: "static-analysis", label: "Static Analysis" },
  { id: "diff", label: "Diff Excerpts" },
];

export function EvidenceTabs({ activeTab, onTabChange }: EvidenceTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabRefs = React.useRef<Map<EvidenceTabId, HTMLButtonElement | null>>(new Map());

  const handleTabClick = (tabId: EvidenceTabId) => {
    if (onTabChange) onTabChange(tabId);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tabId);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    const nextTab = TABS[nextIndex].id;
    handleTabClick(nextTab);
    tabRefs.current.get(nextTab)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Evidence Bundle Sub-Panels"
      className="flex items-center gap-lg border-b border-hairline font-ui select-none"
    >
      {TABS.map((tab, index) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            ref={(el) => {
              tabRefs.current.set(tab.id, el);
            }}
            onClick={() => handleTabClick(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`py-md text-button-md transition-colors focus:outline-none focus:ring-1 focus:ring-ink ${
              isActive
                ? "text-ink border-b-2 border-ink font-medium"
                : "text-mute hover:text-ink border-b-2 border-transparent"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
