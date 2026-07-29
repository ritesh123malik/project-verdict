"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { SearchResultsPanel } from "./search-results-panel";
import type { SearchResultItemData } from "./search-result-item";

const DEBOUNCE_MS = 300;

export function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  const [repositories, setRepositories] = React.useState<SearchResultItemData[]>([]);
  const [pullRequests, setPullRequests] = React.useState<SearchResultItemData[]>([]);
  const [claims, setClaims] = React.useState<SearchResultItemData[]>([]);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const allResults = React.useMemo(
    () => [...repositories, ...pullRequests, ...claims],
    [repositories, pullRequests, claims],
  );

  // Debounced search fetch (300ms)
  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setRepositories([]);
      setPullRequests([]);
      setClaims([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) return;
        const data = await res.json();

        setRepositories(
          (data.repositories || []).map((r: any) => ({
            id: r.id,
            type: "repository",
            title: r.fullName,
            subtitle: `Owner: ${r.ownerLogin}`,
            href: r.href,
          })),
        );

        setPullRequests(
          (data.pullRequests || []).map((pr: any) => ({
            id: pr.id,
            type: "pullRequest",
            title: `PR #${pr.number}: ${pr.title}`,
            subtitle: `${pr.repoFullName} · ${pr.status}${
              typeof pr.trustScore === "number" ? ` · Score: ${pr.trustScore}` : ""
            }`,
            tag: pr.status,
            href: pr.href,
          })),
        );

        setClaims(
          (data.claims || []).map((c: any) => ({
            id: c.id,
            type: "claim",
            title: c.text,
            subtitle: `${c.repoFullName} PR #${c.prNumber} · Category: ${c.category}`,
            tag: c.verdictStatus,
            href: c.href,
          })),
        );
      } catch {
        // Silently handle fetch failure
      } finally {
        setIsLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard navigation & combobox handlers
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (!isOpen || allResults.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev < allResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : allResults.length - 1));
    } else if (e.key === "Enter" && focusedIndex >= 0 && focusedIndex < allResults.length) {
      e.preventDefault();
      const target = allResults[focusedIndex];
      if (target) {
        router.push(target.href);
        setIsOpen(false);
      }
    }
  };

  // Outside click handler
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (item: SearchResultItemData) => {
    router.push(item.href);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-[280px]">
      {/* component.search-pill & component.search-pill-focused per DESIGN.md */}
      <div className="relative flex items-center">
        {/* Search icon */}
        <div className="absolute left-[12px] text-mute pointer-events-none flex items-center">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        {/* Combobox input */}
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          aria-activedescendant={focusedIndex >= 0 ? `search-option-${focusedIndex}` : undefined}
          placeholder="Search repos, PRs, claims…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full h-[40px] pl-[36px] pr-[16px] bg-soft-cloud text-ink text-body-md font-body rounded-[24px] border border-transparent transition-all focus:bg-canvas focus:border-ink focus:ring-4 focus:ring-soft-cloud focus:outline-none placeholder:text-mute"
        />
      </div>

      {/* Results panel overlay */}
      {isOpen && (
        <SearchResultsPanel
          panelRef={panelRef}
          query={query}
          repositories={repositories}
          pullRequests={pullRequests}
          claims={claims}
          isLoading={isLoading}
          focusedIndex={focusedIndex}
          onSelect={handleSelect}
          onHoverIndex={(idx) => setFocusedIndex(idx)}
        />
      )}
    </div>
  );
}
