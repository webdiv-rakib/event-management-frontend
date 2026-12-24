"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { QrCode, Radio } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, PageLoader } from "@/components/ui/StateViews";
import { useEventSocket } from "@/hooks/useEventSocket";
import { useMyEvents } from "@/hooks/useOrganizer";
import type { CheckInStatus } from "@/types/checkin";
import type { SocketConnectionStatus } from "@/types/socket";

const STATUS_BADGE: Record<
  CheckInStatus,
  { variant: "success" | "warning" | "danger"; label: string }
> = {
  VALID: { variant: "success", label: "Checked in" },
  ALREADY_USED: { variant: "warning", label: "Already used" },
  WRONG_EVENT: { variant: "danger", label: "Wrong event" },
  FAKE: { variant: "danger", label: "Fake" },
  INVALID: { variant: "danger", label: "Invalid" },
};

function formatTime(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function connectionBadge(status: SocketConnectionStatus) {
  switch (status) {
    case "connected":
      return (
        <Badge variant="success" pulseDot>
          Live · Synced across scanners
        </Badge>
      );
    case "connecting":
      return <Badge variant="warning">Connecting…</Badge>;
    case "error":
      return <Badge variant="danger">Socket unreachable</Badge>;
    case "disconnected":
      return <Badge variant="warning">Offline · retrying</Badge>;
    default:
      return <Badge variant="neutral">Not started</Badge>;
  }
}

export function OrganizerCheckInClient({
  initialEventId,
}: {
  initialEventId?: string;
}) {
  const [selectedEventId, setSelectedEventId] = useState(initialEventId ?? "");

  const { data: eventsRes, isLoading } = useMyEvents({ page: 1, limit: 50 });
  const events = useMemo(() => eventsRes?.data ?? [], [eventsRes?.data]);

  const effectiveEventId =
    selectedEventId ||
    initialEventId ||
    events[0]?.id ||
    "";

  const { status, checkIns, counters } = useEventSocket(effectiveEventId, {
    enabled: Boolean(effectiveEventId),
  });

  if (isLoading) return <PageLoader label="Loading your events…" />;

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="Create an event first — its live check-in feed will appear here once gates start scanning."
        actionLabel="Create event"
        actionHref="/organizer/events/new"
      />
    );
  }

  const counterCards = [
    { label: "Checked in", value: counters.valid },
    { label: "Total scans", value: counters.total },
    { label: "Already used", value: counters.alreadyUsed },
    { label: "Invalid", value: counters.invalid },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
            <Radio className="h-6 w-6 text-(--es-primary)" />
            Live check-in
          </h1>
          <p className="mt-1 text-sm text-(--es-muted)">
            Real-time gate activity for the selected event — no refresh needed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {connectionBadge(status)}
          <Link href="/scanner" className="es-btn es-btn-primary es-btn-sm">
            <QrCode className="h-4 w-4" />
            Open QR scanner
          </Link>
        </div>
      </div>

      <label className="block max-w-md">
        <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
          Event
        </span>
        <select
          value={effectiveEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          aria-label="Select event for live check-in"
          className="h-10 w-full rounded-[10px] border border-(--es-border-input) bg-(--es-surface) px-3 text-sm font-medium text-(--es-ink) outline-none focus:border-(--es-primary)"
        >
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {counterCards.map((card) => (
          <div key={card.label} className="es-card p-5">
            <p className="text-sm font-medium text-(--es-muted)">{card.label}</p>
            <p className="mt-1 text-3xl font-semibold text-(--es-ink)">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <section aria-label="Live check-in feed">
        <h2 className="mb-3 text-base font-semibold text-(--es-ink)">
          Check-in activity
        </h2>
        {checkIns.length === 0 ? (
          <EmptyState
            title="Waiting for check-ins"
            description={
              status === "connected"
                ? "New scans from any gate will appear here instantly."
                : "The live socket is not connected yet. Scanner-page verification still works; this feed will start syncing once the socket connects."
            }
          />
        ) : (
          <ul className="space-y-3">
            {checkIns.map((item) => {
              const badge = STATUS_BADGE[item.status];
              return (
                <li
                  key={item.id}
                  className="es-card flex flex-wrap items-center gap-4 px-5 py-4"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--es-pill-bg) text-sm font-semibold text-(--es-ink)"
                  >
                    {(item.attendeeName ?? "?").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-(--es-ink)">
                      {item.attendeeName ?? "Attendee"}
                    </p>
                    <p className="text-xs text-(--es-muted)">
                      {[item.tierName, item.gate && `Gate ${item.gate}`, formatTime(item.at)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
