import { EVENT_TIME_ZONE } from "@/lib/event-format";
import type { NormalizedEvent } from "@/types/public-event";

function safeZone(zone: string | undefined): string {
  if (!zone) return EVENT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    return EVENT_TIME_ZONE;
  }
}

export function getEventZone(event: Pick<NormalizedEvent, "timezone">): string {
  return safeZone(event.timezone);
}

function fmt(iso: string, zone: string, opts: Intl.DateTimeFormatOptions) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, ...opts }).format(date);
}

/** "Saturday, Jan 24, 2027" */
export function formatLongDate(iso: string, zone: string): string {
  return (
    fmt(iso, zone, { weekday: "long", month: "short", day: "numeric", year: "numeric" }) ||
    "Date to be announced"
  );
}

/** "9:00 AM" */
export function formatTime(iso: string, zone: string): string {
  return fmt(iso, zone, { hour: "numeric", minute: "2-digit" });
}

/** "Sat, Jan 24, 9:00 AM" */
export function formatDayTime(iso: string, zone: string): string {
  return fmt(iso, zone, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Jan 5, 9:00 AM" */
export function formatShortDateTime(iso: string, zone: string): string {
  return fmt(iso, zone, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function zoneLabel(iso: string, zone: string): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" })
    .formatToParts(new Date(iso))
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? "";
}

function dayKey(iso: string, zone: string): string {
  return fmt(iso, zone, { year: "numeric", month: "2-digit", day: "2-digit" });
}

/** "9:00 AM – 6:30 PM (GMT+6)", or with dates when the event spans days. */
export function formatTimeRange(startIso: string, endIso: string, zone: string): string {
  const label = zoneLabel(startIso, zone);
  const suffix = label ? ` (${label})` : "";
  if (!startIso) return "Time to be announced";
  if (!endIso || Number.isNaN(new Date(endIso).getTime())) {
    return `${formatTime(startIso, zone)}${suffix}`;
  }
  if (dayKey(startIso, zone) === dayKey(endIso, zone)) {
    return `${formatTime(startIso, zone)} – ${formatTime(endIso, zone)}${suffix}`;
  }
  return `${formatShortDateTime(startIso, zone)} – ${formatShortDateTime(endIso, zone)}${suffix}`;
}

/** "Sales open Jan 5, 9:00 AM – Jan 20, 5:00 PM" or null when there is no window. */
export function formatSaleWindow(
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  zone: string
): string | null {
  if (startsAt && endsAt) {
    return `On sale ${formatShortDateTime(startsAt, zone)} – ${formatShortDateTime(endsAt, zone)}`;
  }
  if (startsAt) return `On sale from ${formatShortDateTime(startsAt, zone)}`;
  if (endsAt) return `On sale until ${formatShortDateTime(endsAt, zone)}`;
  return null;
}

export function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "");
  return letters.join("") || "EV";
}

/** Google Maps directions link built from the venue text (no API key needed). */
export function buildDirectionsUrl(event: NormalizedEvent): string | null {
  const parts = [event.venueName, event.address, event.city, event.country].filter(
    (p): p is string => Boolean(p && p.trim())
  );
  if (parts.length === 0) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(parts.join(", "))}`;
}
