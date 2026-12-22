import type {
  EventCardData,
  EventItem,
  StockLevel,
} from "@/types/public-event";

export const EVENT_TIME_ZONE = "Asia/Dhaka";

const LOW_STOCK_THRESHOLD = 20;
const SELLING_FAST_RATIO = 0.7;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "Sat, Jan 24 · 9:00 AM" in Asia/Dhaka, from a real ISO date. */
export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  const parts = Object.fromEntries(
    dateFormatter.formatToParts(date).map((p) => [p.type, p.value])
  );
  return `${parts.weekday}, ${parts.month} ${parts.day} · ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
}

/** "৳1,500" or "Free". */
export function formatBdtPrice(amount: number): string {
  if (amount <= 0) return "Free";
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

function getVenueLabel(event: EventItem): string {
  if (event.format === "ONLINE") return "Online";
  const parts = [event.venueName, event.city].filter(
    (p): p is string => Boolean(p && p.trim())
  );
  return parts.length ? parts.join(", ") : "Venue to be announced";
}

function getStock(
  remaining: number | null,
  sold: number | null,
  total: number | null
): StockLevel {
  if (remaining === null || sold === null || !total) return null;
  if (remaining <= 0) return "sold-out";
  if (remaining <= LOW_STOCK_THRESHOLD) return "few-left";
  if (sold / total >= SELLING_FAST_RATIO) return "selling-fast";
  return null;
}

/** Normalises an API event into the shape EventCard renders. */
export function toEventCardData(event: EventItem): EventCardData {
  const tiers = (event.ticketTypes ?? []).filter((t) => t.status === "ACTIVE");
  const hasTiers = tiers.length > 0;

  const minPrice = hasTiers ? Math.min(...tiers.map((t) => t.price)) : null;
  const total = hasTiers
    ? tiers.reduce((sum, t) => sum + t.totalQuantity, 0)
    : null;
  const sold = hasTiers
    ? tiers.reduce((sum, t) => sum + (t.soldQuantity ?? 0), 0)
    : null;
  const reserved = hasTiers
    ? tiers.reduce((sum, t) => sum + (t.reservedQuantity ?? 0), 0)
    : 0;
  const remaining =
    total !== null && sold !== null ? Math.max(total - sold - reserved, 0) : null;

  return {
    id: event.id,
    title: event.title,
    imageUrl: event.bannerUrl || null,
    categoryName: event.category?.name ?? "Event",
    categorySlug: event.category?.slug ?? "",
    startAt: event.startAt,
    venueLabel: getVenueLabel(event),
    minPrice,
    stock: getStock(remaining, sold, total),
    remaining,
    sold,
    total,
  };
}
