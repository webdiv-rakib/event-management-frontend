import type {
  ApiEvent,
  ApiTicketType,
  NormalizedEvent,
  NormalizedTicketType,
} from "@/types/public-event";

/** Converts a number or numeric string to a finite number, else null. */
export function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Normalises one ticket tier. Returns null when the price is missing or invalid,
 * so a bad tier never shows as "Free" or "৳NaN".
 */
export function normalizeTicketType(
  raw: ApiTicketType,
  index = 0
): NormalizedTicketType | null {
  const price = toNumber(raw.price);
  if (price === null || price < 0) return null;

  const totalQuantity = Math.max(toNumber(raw.totalQuantity) ?? 0, 0);
  const soldQuantity = Math.max(toNumber(raw.soldQuantity) ?? 0, 0);
  const reservedQuantity = Math.max(toNumber(raw.reservedQuantity) ?? 0, 0);
  const fromApi = toNumber(raw.availableQuantity);
  const availableQuantity = Math.max(
    fromApi ?? totalQuantity - soldQuantity - reservedQuantity,
    0
  );

  return {
    ...raw,
    id: raw.id ?? `tier-${index}`,
    price,
    totalQuantity,
    soldQuantity,
    reservedQuantity,
    availableQuantity,
    minPerBooking: Math.max(toNumber(raw.minPerBooking) ?? 1, 1),
    maxPerBooking: Math.max(toNumber(raw.maxPerBooking) ?? 10, 1),
  };
}

/** The single place where API events are converted to app-ready numbers. */
export function normalizeEvent(raw: ApiEvent): NormalizedEvent {
  const ticketTypes = (raw.ticketTypes ?? []).flatMap((tier, i) => {
    const normalized = normalizeTicketType(tier, i);
    return normalized ? [normalized] : [];
  });
  // The online join link is never exposed to the public pages.
  return {
    ...raw,
    // The API sends the category as an object only.
    categoryId: raw.categoryId ?? raw.category?.id ?? "",
    onlineUrl: null,
    ticketTypes,
  };
}
