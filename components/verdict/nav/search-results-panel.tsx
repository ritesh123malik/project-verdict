import * as React from "react";

import { SearchResultItem, SearchResultItemData } from "./search-result-item";

import { EmptyState } from "@/components/verdict/shared/empty-state";
import { LoadingState } from "@/components/verdict/shared/loading-state";

interface SearchResultsPanelProps {
  repositories: SearchResultItemData[];
  pullRequests: SearchResultItemData[];
  claims: SearchResultItemData[];
  isLoading: boolean;
  focusedIndex: number;
  onSelect: (item: SearchResultItemData) => void;
  onHoverIndex: (index: number) => void;
  panelRef: React.RefObject<HTMLDivElement | null>;
  query: string;
}

export function SearchResultsPanel({
  repositories,
  pullRequests,
  claims,
  isLoading,
  focusedIndex,
  onSelect,
  onHoverIndex,
  panelRef,
  query,
}: SearchResultsPanelProps) {
  const allResults = [...repositories, ...pullRequests, ...claims];

  return (
    <div
      ref={panelRef}
      id="global-search-results"
      role="listbox"
      aria-label="Search results"
      className="absolute top-[calc(100%+8px)] right-0 left-0 sm:left-auto sm:w-[480px] max-h-[520px] bg-canvas border border-hairline shadow-lg z-50 overflow-y-auto font-body"
    >
      {isLoading ? (
        <div className="p-md">
          <LoadingState variant="text" rows={4} label="Searching repositories, PRs, and claims…" />
        </div>
      ) : allResults.length === 0 ? (
        <div className="p-md">
          <EmptyState
            icon="🔍"
            heading="No Results Found"
            body={`No matching repositories, pull requests, or claims found for "${query}".`}
          />
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {/* Section 1: Repositories */}
          {repositories.length > 0 && (
            <div>
              <div className="bg-soft-cloud px-md py-xs text-caption-sm font-ui text-mute uppercase tracking-wider border-b border-hairline-soft">
                Repositories ({repositories.length})
              </div>
              {repositories.map((item) => {
                const index = allResults.findIndex((r) => r.id === item.id);
                return (
                  <SearchResultItem
                    key={item.id}
                    id={`search-option-${index}`}
                    item={item}
                    isFocused={index === focusedIndex}
                    onSelect={() => onSelect(item)}
                    onMouseEnter={() => onHoverIndex(index)}
                  />
                );
              })}
            </div>
          )}

          {/* Section 2: Pull Requests */}
          {pullRequests.length > 0 && (
            <div>
              <div className="bg-soft-cloud px-md py-xs text-caption-sm font-ui text-mute uppercase tracking-wider border-b border-hairline-soft">
                Pull Requests ({pullRequests.length})
              </div>
              {pullRequests.map((item) => {
                const index = allResults.findIndex((r) => r.id === item.id);
                return (
                  <SearchResultItem
                    key={item.id}
                    id={`search-option-${index}`}
                    item={item}
                    isFocused={index === focusedIndex}
                    onSelect={() => onSelect(item)}
                    onMouseEnter={() => onHoverIndex(index)}
                  />
                );
              })}
            </div>
          )}

          {/* Section 3: Claims */}
          {claims.length > 0 && (
            <div>
              <div className="bg-soft-cloud px-md py-xs text-caption-sm font-ui text-mute uppercase tracking-wider border-b border-hairline-soft">
                Extracted Claims ({claims.length})
              </div>
              {claims.map((item) => {
                const index = allResults.findIndex((r) => r.id === item.id);
                return (
                  <SearchResultItem
                    key={item.id}
                    id={`search-option-${index}`}
                    item={item}
                    isFocused={index === focusedIndex}
                    onSelect={() => onSelect(item)}
                    onMouseEnter={() => onHoverIndex(index)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
