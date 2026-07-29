"use client";

import { useUrlFilters } from "@/src/hooks/use-url-filters";
import { FilterChipGroup } from "@/components/verdict/shared/filter-chip-group";

interface FilterSidebarProps {
  activeStatus: string;
  activeSort: string;
}

export function RepositoryFilterSidebar({ activeStatus, activeSort }: FilterSidebarProps) {
  // Use generic URL filters hook for bookmarkable & shareable state
  const [filters, setFilter] = useUrlFilters({
    status: activeStatus || "all",
    sort: activeSort || "recent",
  });

  return (
    <aside className="w-[240px] shrink-0 space-y-section font-ui select-none">
      {/* Activity Status Filter Group */}
      <div className="space-y-sm">
        <h3 className="text-body-strong text-ink border-b border-hairline pb-[6px] uppercase tracking-tight font-heading">
          ACTIVITY STATUS
        </h3>
        <FilterChipGroup
          label="Filter by activity status"
          options={[
            { value: "all", label: "All Repos" },
            { value: "active", label: "Active (Verified)" },
            { value: "unverified", label: "Unverified" },
          ]}
          selectedValue={filters.status}
          onChange={(val) => setFilter("status", val)}
        />
      </div>

      {/* Sort Order Filter Group */}
      <div className="space-y-sm">
        <h3 className="text-body-strong text-ink border-b border-hairline pb-[6px] uppercase tracking-tight font-heading">
          SORT ORDER
        </h3>
        <FilterChipGroup
          label="Sort repositories"
          options={[
            { value: "recent", label: "Recent" },
            { value: "name", label: "Name" },
            { value: "score", label: "Trust Score" },
          ]}
          selectedValue={filters.sort}
          onChange={(val) => setFilter("sort", val)}
        />
      </div>
    </aside>
  );
}
