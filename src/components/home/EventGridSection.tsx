"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarX } from "lucide-react";
import {
  EventCard,
  EventCardSkeleton,
} from "@/components/events/EventCard";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { toEventCardData } from "@/lib/event-format";
import type { EventItem } from "@/types/event";

interface EventGridSectionProps {
  id: string;
  title: string;
  description?: string;
  events: EventItem[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  skeletonCount: number;
  emptyTitle: string;
  emptyDescription: string;
  showViewAll?: boolean;
  animateOnView?: boolean;
}

const GRID =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function EventGridSection({
  id,
  title,
  description,
  events,
  isLoading,
  isError,
  onRetry,
  skeletonCount,
  emptyTitle,
  emptyDescription,
  showViewAll = false,
  animateOnView = false,
}: EventGridSectionProps) {
  const headingId = `${id}-heading`;
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(!animateOnView);

  useEffect(() => {
    if (!animateOnView) return;
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      const rafId = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [animateOnView]);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={headingId}
      className="mx-auto w-full max-w-[1320px] scroll-mt-20 overflow-x-clip px-4 pt-8 pb-12 sm:px-6 lg:px-10"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id={headingId}
            className="text-2xl font-bold tracking-[-0.02em] text-(--es-ink)"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm text-(--es-muted)">{description}</p>
          )}
        </div>
        {showViewAll && (
          <Link
            href={ROUTES.EVENTS}
            className="rounded-md text-sm font-semibold text-(--es-link) hover:text-(--es-link-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
          >
            View all
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className={GRID} role="status" aria-label={`Loading ${title}`}>
          {Array.from({ length: skeletonCount }, (_, i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title={`Could not load ${title.toLowerCase()}`}
          message="Please check your connection and try again."
          onRetry={onRetry}
        />
      ) : !events || events.length === 0 ? (
        <EmptyState
          icon={<CalendarX className="h-5 w-5" />}
          title={emptyTitle}
          description={emptyDescription}
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      ) : (
        <ul className={GRID}>
          {events.map((event, index) => (
            <li
              key={event.id}
              className={
                animateOnView
                  ? inView
                    ? "es-card-slide-in"
                    : "-translate-x-10 opacity-0"
                  : undefined
              }
              style={
                animateOnView && inView
                  ? { animationDelay: `${index * 120}ms` }
                  : undefined
              }
            >
              <EventCard event={toEventCardData(event)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
