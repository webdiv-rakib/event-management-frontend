"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarX, SearchX, SlidersHorizontal, Search } from "lucide-react";
import { ActiveFilterChips, buildChips } from "@/components/events/ActiveFilterChips";
import { CategoryPills } from "@/components/events/CategoryPills";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { DebouncedInput } from "@/components/events/DebouncedInput";
import { EventCard } from "@/components/events/EventCard";
import { EventFilterFields } from "@/components/events/EventFilterFields";
import { EVENTS_GRID, EventsGridSkeleton } from "@/components/events/EventsPageSkeleton";
import { FilterDialog } from "@/components/events/FilterDialog";
import { Pagination } from "@/components/events/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useEventFilters } from "@/hooks/useEventFilters";
import { useEventsPage, useHomeCategories } from "@/hooks/usePublicEvents";
import { toEventCardData } from "@/lib/event-format";
import {
  SORT_OPTIONS,
  countPanelFilters,
  hasActiveFilters,
  toPublicEventsParams,
  type EventSortKey,
} from "@/lib/event-filters";
import { cn } from "@/lib/format";
import { DEFAULT_EVENT_CATEGORIES } from "@/services/event.service";
import type { EventFilters } from "@/lib/event-filters";

export function EventsPageClient() {
  const { filters, update, clearFilters, hrefForPage } = useEventFilters();
  const [panelOpen, setPanelOpen] = useState(false);

  const { data: categoryData } = useHomeCategories();
  const categories = categoryData ?? DEFAULT_EVENT_CATEGORIES;

  const params = useMemo(() => toPublicEventsParams(filters), [filters]);
  const { data, isPending, isError, isPlaceholderData, refetch } =
    useEventsPage(params);

  const total = data?.meta.total ?? 0;
  const totalPages = data?.meta.totalPages ?? 0;
  const filtered = hasActiveFilters(filters);
  const chips = useMemo(() => buildChips(filters, categories), [filters, categories]);
  const panelCount = countPanelFilters(filters);

  // A page beyond the last one (stale link) falls back to the last page.
  useEffect(() => {
    if (!isPlaceholderData && totalPages > 0 && filters.page > totalPages) {
      update({ page: totalPages }, { replace: true });
    }
  }, [filters.page, totalPages, isPlaceholderData, update]);

  const commitSearch = useCallback(
    (v: string) => update({ search: v }, { replace: true }),
    [update]
  );
  const change = useCallback(
    (patch: Partial<EventFilters>, options?: { replace?: boolean }) =>
      update(patch, options),
    [update]
  );

  const resultLabel = isPending
    ? "Show results"
    : `Show ${total.toLocaleString("en-US")} ${total === 1 ? "event" : "events"}`;

  let body: React.ReactNode;
  if (isPending) {
    body = <EventsGridSkeleton />;
  } else if (isError && !data) {
    body = (
      <ErrorState
        title="Could not load events"
        message="Please check your connection and try again."
        onRetry={() => void refetch()}
      />
    );
  } else if (!data || data.events.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={<SearchX className="h-5 w-5" />}
        title="No events match your filters"
        description="Try a different keyword, widen the dates or price, or reset everything."
        actionLabel="Clear filters"
        onAction={clearFilters}
      />
    ) : (
      <EmptyState
        icon={<CalendarX className="h-5 w-5" />}
        title="No events yet"
        description="New events are added every day. Check back soon."
        actionLabel="Back to home"
        actionHref={ROUTES.HOME}
      />
    );
  } else {
    body = (
      <>
        <ul
          className={cn(EVENTS_GRID, isPlaceholderData && "opacity-60 transition-opacity")}
          aria-busy={isPlaceholderData}
        >
          {data.events.map((event) => (
            <li key={event.id}>
              <EventCard event={toEventCardData(event)} />
            </li>
          ))}
        </ul>
        <Pagination
          page={filters.page}
          totalPages={totalPages}
          hrefForPage={hrefForPage}
        />
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-6 lg:px-10">
      <DemoLabel areas={["events"]} bare />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-(--es-ink) sm:text-4xl">
          All events
        </h1>
        <p className="text-sm text-(--es-muted)" role="status" aria-live="polite">
          {isPending
            ? "Loading events…"
            : isError && !data
              ? ""
              : `${total.toLocaleString("en-US")} ${total === 1 ? "event" : "events"}${filtered ? " found" : ""}`}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-[1_1_260px] md:max-w-xl">
            <DebouncedInput
              id="events-search"
              label="Search events"
              type="search"
              value={filters.search}
              onCommit={commitSearch}
              placeholder="Event, artist or organizer"
              icon={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="es-btn md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{panelCount > 0 ? ` (${panelCount})` : ""}
          </button>
          <div className="flex items-center gap-2 md:ml-auto">
            <label htmlFor="events-sort" className="sr-only md:not-sr-only md:text-[13px] md:font-medium md:text-(--es-label)">
              Sort by
            </label>
            <select
              id="events-sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as EventSortKey })}
              className="es-input !w-auto min-w-[170px] pr-8"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <CategoryPills
          categories={categories}
          selected={filters.category}
          onSelect={(slug) => update({ category: slug })}
        />

        <div className="hidden md:block">
          <EventFilterFields
            idPrefix="inline"
            filters={filters}
            onChange={change}
            layout="inline"
          />
        </div>

        <ActiveFilterChips
          chips={chips}
          onRemove={(clear) => update(clear)}
          onClearAll={clearFilters}
        />
      </div>

      <div className="mt-6">{body}</div>

      <FilterDialog
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        filters={filters}
        onChange={change}
        onClear={clearFilters}
        resultLabel={resultLabel}
      />
    </div>
  );
}
