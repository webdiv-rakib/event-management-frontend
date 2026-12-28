"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  cardEntrance?: "left-to-right" | "right-to-left";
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
  cardEntrance,
}: EventGridSectionProps) {
  const headingId = `${id}-heading`;
  const shouldAnimate = Boolean(cardEntrance);
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(!shouldAnimate);

  useEffect(() => {
    if (!shouldAnimate) return;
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
      { threshold: 0.2, rootMargin: "0px 0px -60px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldAnimate]);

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
          {events.map((event, index) => {
            let itemClass: string | undefined;
            let itemStyle: CSSProperties | undefined;

            if (cardEntrance) {
              const isRightToLeft = cardEntrance === "right-to-left";
              const rowStart = Math.floor(index / 4) * 4;
              const rowLen = Math.min(4, events.length - rowStart);
              const posInRow = index - rowStart;
              const step = isRightToLeft
                ? rowStart + (rowLen - 1 - posInRow)
                : index;

              itemClass = inView
                ? isRightToLeft
                  ? "es-card-slide-in-right"
                  : "es-card-slide-in-left"
                : isRightToLeft
                  ? "translate-x-16 opacity-0"
                  : "-translate-x-16 opacity-0";

              if (inView) {
                itemStyle = { animationDelay: `${180 + step * 180}ms` };
              }
            }

            return (
              <li key={event.id} className={itemClass} style={itemStyle}>
                <EventCard event={toEventCardData(event)} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
