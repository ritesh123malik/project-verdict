"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export function useUrlFilters<T extends Record<string, string>>(
  defaultFilters: T,
): [T, (key: keyof T, value: string) => void, (newFilters: Partial<T>) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Compute current typed filter state from URL search params with fallback to defaultFilters
  const filters = useMemo(() => {
    const current = { ...defaultFilters };
    for (const key of Object.keys(defaultFilters)) {
      const paramVal = searchParams.get(key);
      if (paramVal !== null && paramVal !== undefined) {
        (current as Record<string, string>)[key] = paramVal;
      }
    }
    return current;
  }, [searchParams, defaultFilters]);

  // Set a single filter key, updating the URL query params without page reload
  const setFilter = useCallback(
    (key: keyof T, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const strKey = String(key);
      const defaultVal = defaultFilters[key];

      if (value === defaultVal || value === "all" || value === "") {
        params.delete(strKey);
      } else {
        params.set(strKey, value);
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.push(targetUrl);
    },
    [router, pathname, searchParams, defaultFilters],
  );

  // Batch update multiple filters simultaneously
  const setFilters = useCallback(
    (newFilters: Partial<T>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(newFilters)) {
        if (value === undefined) continue;
        const defaultVal = defaultFilters[key];
        if (value === defaultVal || value === "all" || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.push(targetUrl);
    },
    [router, pathname, searchParams, defaultFilters],
  );

  return [filters, setFilter, setFilters];
}
