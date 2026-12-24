"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  CalendarX,
  MapPin,
  Monitor,
  SearchX,
} from "lucide-react";
import { EventImage, StockBadge } from "@/components/events/EventCard";
import { EventDetailSkeleton } from "@/components/event-detail/EventDetailSkeleton";
import { ShareButton } from "@/components/event-detail/ShareButton";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { TicketPanel } from "@/components/event-detail/TicketPanel";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { subscribeInventoryUpdates } from "@/hooks/useEventSocket";
import {
  EVENT_DETAIL_QUERY_KEY,
  useEventDetail,
} from "@/hooks/usePublicEvents";
import { ApiError } from "@/lib/axios";
import {
  buildDirectionsUrl,
  formatDayTime,
  formatLongDate,
  formatTimeRange,
  getEventZone,
  initials,
} from "@/lib/event-detail-format";
import { toEventCardData } from "@/lib/event-format";
import { sanitizeSelection, type Selection } from "@/lib/ticket-selection";
import type { EventDetailResult, NormalizedEvent } from "@/types/public-event";
import type { InventoryUpdatePayload } from "@/types/socket";

function applyInventoryUpdate(
  prev: EventDetailResult | undefined,
  payload: InventoryUpdatePayload,
): EventDetailResult | undefined {
  if (!prev || !prev.available) return prev;
  const tiers = prev.event.ticketTypes;
  if (!tiers.length) return prev;

  let changed = false;

  const updateTier = (tier: (typeof tiers)[number]) => {
    let next = tier;

    if (payload.soldOut === true && next.availableQuantity !== 0) {
      next = { ...next, availableQuantity: 0 };
      changed = true;
    }

    if (Array.isArray(payload.tiers)) {
      const match = payload.tiers.find(
        (t) => (t.id ?? t.tierId) === tier.id,
      );
      if (match) {
        const totalQuantity =
          typeof match.capacity === "number" && Number.isFinite(match.capacity)
            ? Math.max(0, match.capacity)
            : next.totalQuantity;
        const soldQuantity =
          typeof match.sold === "number" && Number.isFinite(match.sold)
            ? Math.max(0, match.sold)
            : next.soldQuantity;
        const availableQuantity =
          typeof match.remaining === "number" && Number.isFinite(match.remaining)
            ? Math.max(0, match.remaining)
            : Math.max(0, totalQuantity - soldQuantity - next.reservedQuantity);

        if (
          totalQuantity !== next.totalQuantity ||
          soldQuantity !== next.soldQuantity ||
          availableQuantity !== next.availableQuantity
        ) {
          next = { ...next, totalQuantity, soldQuantity, availableQuantity };
          changed = true;
        }
      }
      return next;
    }

    const flatTierId =
      typeof payload.ticketTypeId === "string"
        ? payload.ticketTypeId
        : typeof payload.tierId === "string"
          ? payload.tierId
          : null;

    if (flatTierId && flatTierId === tier.id) {
      const rawAvailable =
        typeof payload.availableQuantity === "number"
          ? payload.availableQuantity
          : typeof payload.remaining === "number"
            ? payload.remaining
            : null;
      const rawSold =
        typeof payload.soldQuantity === "number"
          ? payload.soldQuantity
          : typeof payload.sold === "number"
            ? payload.sold
            : null;

      const soldQuantity =
        rawSold !== null && Number.isFinite(rawSold)
          ? Math.max(0, rawSold)
          : next.soldQuantity;
      const availableQuantity =
        rawAvailable !== null && Number.isFinite(rawAvailable)
          ? Math.max(0, rawAvailable)
          : next.availableQuantity;

      if (
        soldQuantity !== next.soldQuantity ||
        availableQuantity !== next.availableQuantity
      ) {
        next = { ...next, soldQuantity, availableQuantity };
        changed = true;
      }
    }

    return next;
  };

  const nextTicketTypes = tiers.map(updateTier);
  if (!changed) return prev;

  return {
    ...prev,
    event: {
      ...prev.event,
      ticketTypes: nextTicketTypes,
    },
  };
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

/** Wall-clock time that refreshes every 30s so sale windows flip without a reload. */
function useNow(intervalMs = 30000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function InfoCell({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 px-[18px] py-4">
      <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-(--es-canvas) text-(--es-secondary)">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-(--es-muted)">{label}</p>
        <p className="mt-0.5 font-semibold break-words">{children}</p>
      </div>
    </div>
  );
}

function EventDetailView({
  event,
  queryId,
}: {
  event: NormalizedEvent;
  queryId: string;
}) {
  const queryClient = useQueryClient();
  const now = useNow();
  const zone = getEventZone(event);
  const card = useMemo(() => toEventCardData(event), [event]);
  const [rawSelection, setRawSelection] = useState<Selection>({});

  const eventClosed =
    event.status !== "PUBLISHED" ||
    (Boolean(event.endAt) && new Date(event.endAt).getTime() < now);

  useEffect(() => {
    if (eventClosed) return;
    return subscribeInventoryUpdates(event.id, (payload) => {
      queryClient.setQueryData<EventDetailResult>(
        EVENT_DETAIL_QUERY_KEY(queryId),
        (prev) => applyInventoryUpdate(prev, payload),
      );
      if (queryId !== event.id) {
        queryClient.setQueryData<EventDetailResult>(
          EVENT_DETAIL_QUERY_KEY(event.id),
          (prev) => applyInventoryUpdate(prev, payload),
        );
      }
    });
  }, [event.id, eventClosed, queryClient, queryId]);

  // Stock stays in the query cache; the selection is re-clamped against it on every render.
  const selection = useMemo(
    () => sanitizeSelection(event.ticketTypes, rawSelection, now, eventClosed),
    [event.ticketTypes, rawSelection, now, eventClosed]
  );

  const handleChange = useCallback((tierId: string, quantity: number) => {
    setRawSelection((prev) => ({ ...prev, [tierId]: quantity }));
  }, []);

  const isOnline = event.format === "ONLINE";
  const isHybrid = event.format === "HYBRID";
  const directions = isOnline ? null : buildDirectionsUrl(event);
  const organizerName = event.organization?.name ?? event.organizer?.name ?? null;
  const addressLine = [event.address, event.city, event.country]
    .filter((p): p is string => Boolean(p && p.trim()))
    .join(", ");
  const venueTitle = isOnline
    ? "Online event"
    : event.venueName || event.city || "Venue to be announced";
  const about = event.description?.trim() || event.shortDescription?.trim() || "";
  const categoryName = event.category?.name;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pb-14">
      <DemoLabel areas={["events", "booking"]} bare />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href={ROUTES.HOME} className={`font-medium hover:text-(--es-link) ${FOCUS}`}>
              Home
            </Link>
          </li>
          {event.category && (
            <>
              <li aria-hidden="true" className="text-(--es-muted)">/</li>
              <li>
                <Link
                  href={`${ROUTES.EVENTS}?category=${encodeURIComponent(event.category.slug)}`}
                  className={`text-(--es-muted) hover:text-(--es-link) ${FOCUS}`}
                >
                  {event.category.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true" className="text-(--es-muted)">/</li>
          <li aria-current="page" className="min-w-0 truncate text-(--es-muted)">
            {event.title}
          </li>
        </ol>
      </nav>

      <EventImage
        imageUrl={event.bannerUrl || null}
        alt={`${event.title} banner`}
        categorySlug={event.category?.slug ?? ""}
        className="h-[200px] w-full rounded-[18px] sm:h-[300px]"
        iconClassName="h-24 w-24"
        sizes="(min-width: 1240px) 1160px, 100vw"
      />

      <div className="mt-7 grid items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Header + key facts */}
        <div className="flex min-w-0 flex-col gap-7 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {categoryName && <span className="es-chip">{categoryName}</span>}
              {isOnline && <span className="es-chip">Online</span>}
              {isHybrid && <span className="es-chip">Hybrid</span>}
              {card.stock && <StockBadge event={card} />}
            </div>
            <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] sm:text-4xl">
              {event.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              {organizerName && (
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--es-blue) text-xs font-semibold text-white"
                  >
                    {initials(organizerName)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-(--es-muted)">Organized by</p>
                    <p className="truncate font-semibold">{organizerName}</p>
                  </div>
                </div>
              )}
              <div className="ml-auto">
                <ShareButton title={event.title} />
              </div>
            </div>
          </div>

          <div className="es-card grid grid-cols-1 divide-y divide-(--es-border-divider) sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <InfoCell icon={<Calendar className="h-[18px] w-[18px]" aria-hidden="true" />} label="Date">
              {formatLongDate(event.startAt, zone)}
            </InfoCell>
            <InfoCell icon={<Clock className="h-[18px] w-[18px]" aria-hidden="true" />} label="Time">
              {formatTimeRange(event.startAt, event.endAt, zone)}
            </InfoCell>
            <InfoCell
              icon={
                isOnline ? (
                  <Monitor className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
                )
              }
              label={isOnline ? "Location" : "Venue"}
            >
              {venueTitle}
              {event.city && !isOnline && event.venueName ? `, ${event.city}` : ""}
            </InfoCell>
          </div>
        </div>

        {/* Tickets: second on mobile, sticky right column on desktop */}
        <div className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <TicketPanel
            eventId={event.id}
            tiers={event.ticketTypes}
            selection={selection}
            onChange={handleChange}
            now={now}
            eventClosed={eventClosed}
            zone={zone}
          />
        </div>

        {/* Details */}
        <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="mb-2.5 text-xl font-bold">
              About this event
            </h2>
            {about ? (
              <p className="text-[15px] leading-[1.7] whitespace-pre-line text-(--es-muted)">
                {about}
              </p>
            ) : (
              <p className="text-[15px] text-(--es-muted)">
                The organizer has not added a description yet.
              </p>
            )}
          </section>

          <section aria-labelledby="schedule-heading">
            <h2 id="schedule-heading" className="mb-1.5 text-xl font-bold">
              Schedule
            </h2>
            <dl className="divide-y divide-(--es-border-divider)">
              <div className="flex gap-4 py-3">
                <dt className="w-16 shrink-0 text-[13px] font-bold">Starts</dt>
                <dd>{formatDayTime(event.startAt, zone)}</dd>
              </div>
              <div className="flex gap-4 py-3">
                <dt className="w-16 shrink-0 text-[13px] font-bold">Ends</dt>
                <dd>{formatDayTime(event.endAt, zone)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="venue-heading">
            <h2 id="venue-heading" className="mb-3 text-xl font-bold">
              {isOnline ? "Location" : "Venue"}
            </h2>
            <div className="es-card flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              {isOnline ? (
                <>
                  <Monitor className="h-[18px] w-[18px] shrink-0 text-(--es-muted)" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Online event</p>
                    <p className="text-[13px] text-(--es-muted)">
                      Joining details are shared with ticket holders after purchase.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <MapPin className="h-[18px] w-[18px] shrink-0 text-(--es-muted)" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    {event.venueName && <p className="font-semibold">{event.venueName}</p>}
                    <p className="text-[14px] text-(--es-muted)">
                      {addressLine || "Address to be announced"}
                    </p>
                    {isHybrid && (
                      <p className="mt-1 text-[13px] text-(--es-muted)">
                        Also available online. Joining details are shared with ticket holders.
                      </p>
                    )}
                  </div>
                  {directions && (
                    <a
                      href={directions}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-[13px] font-semibold text-(--es-link) hover:text-(--es-link-hover) ${FOCUS}`}
                    >
                      Directions
                      <span className="sr-only"> (opens Google Maps in a new tab)</span>
                    </a>
                  )}
                </>
              )}
            </div>
          </section>

          <ReviewsSection
            eventId={event.id}
            eventTitle={event.title}
            eventEnded={Boolean(event.endAt) && new Date(event.endAt).getTime() < now}
          />
        </div>
      </div>
    </div>
  );
}

export function EventDetailClient({ id }: { id: string }) {
  const { data, isPending, isError, error, refetch } = useEventDetail(id);

  if (isPending) return <EventDetailSkeleton />;

  const shell = (node: React.ReactNode) => (
    <div className="mx-auto w-full max-w-[640px] px-4 py-16 sm:px-6">
      <h1 className="sr-only">Event details</h1>
      {node}
    </div>
  );

  if (isError) {
    if (error instanceof ApiError && error.statusCode === 404) {
      return shell(
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="Event not found"
          description="This event may have been removed, or the link is incorrect."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      );
    }
    return shell(
      <ErrorState
        title="Could not load this event"
        message="Please check your connection and try again."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!data.available) {
    return shell(
      <EmptyState
        icon={<CalendarX className="h-5 w-5" />}
        title="Event details are not available yet"
        description="We are still getting event pages ready. Browse events in the meantime."
        actionLabel="Browse all events"
        actionHref={ROUTES.EVENTS}
      />
    );
  }

  return <EventDetailView key={data.event.id} event={data.event} queryId={id} />;
}
