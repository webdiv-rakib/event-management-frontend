import { EventCardSkeleton } from "@/components/events/EventCard";

export const EVENTS_GRID =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function EventsGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={EVENTS_GRID} role="status" aria-label="Loading events">
      {Array.from({ length: count }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Suspense fallback while the query string is read. */
export function EventsPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-6 lg:px-10">
      <div className="h-9 w-48 animate-pulse rounded bg-(--es-track)" />
      <div className="mt-6 mb-8 h-11 max-w-xl animate-pulse rounded-[10px] bg-(--es-track)" />
      <EventsGridSkeleton />
    </div>
  );
}
