"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  EMPTY_FILTERS,
  parseEventFilters,
  serializeEventFilters,
  type EventFilters,
} from "@/lib/event-filters";

interface UpdateOptions {
  /** Replace the current history entry (used while typing). */
  replace?: boolean;
}

/**
 * The URL query string is the single source of truth for /events state.
 * Any change except an explicit `page` resets to page 1.
 */
export function useEventFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();

  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the query string
  const filters = useMemo(() => parseEventFilters(searchParams), [queryKey]);

  const navigate = useCallback(
    (next: EventFilters, options: UpdateOptions = {}) => {
      const qs = serializeEventFilters(next).toString();
      if (qs === queryKey) return;
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (options.replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [pathname, queryKey, router]
  );

  const update = useCallback(
    (patch: Partial<EventFilters>, options: UpdateOptions = {}) => {
      const next: EventFilters = { ...filters, ...patch };
      if (!("page" in patch)) next.page = 1;
      navigate(next, options);
    },
    [filters, navigate]
  );

  const clearFilters = useCallback(() => {
    navigate({ ...EMPTY_FILTERS, sort: filters.sort });
  }, [filters.sort, navigate]);

  const hrefForPage = useCallback(
    (page: number) => {
      const qs = serializeEventFilters({ ...filters, page }).toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [filters, pathname]
  );

  return { filters, update, clearFilters, hrefForPage };
}
