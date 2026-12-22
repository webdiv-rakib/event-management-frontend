import { ROUTES } from "@/config/navigation";
import {
  MAX_TICKETS_PER_ORDER,
  TIER_STATUS_LABEL,
  getTierStatus,
  sanitizeSelection,
  type Selection,
} from "@/lib/ticket-selection";
import type { NormalizedTicketType } from "@/types/public-event";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_PAIRS = 20;

export function isValidEventId(value: string | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export function isValidBookingId(value: string | null): value is string {
  return Boolean(value && ID_RE.test(value));
}

/** Parses `tierId:qty,tierId:qty`. Never trusts the input: bad pairs are dropped. */
export function parseTicketsParam(value: string | null): Selection {
  const result: Selection = {};
  if (!value) return result;
  for (const pair of value.split(",").slice(0, MAX_PAIRS)) {
    const [id, qty, ...rest] = pair.split(":");
    if (rest.length > 0 || !id || !ID_RE.test(id) || !qty || !/^\d{1,3}$/.test(qty)) {
      continue;
    }
    const n = Number(qty);
    if (n < 1 || id in result) continue;
    result[id] = Math.min(n, 999);
  }
  return result;
}

export function serializeTickets(selection: Selection): string {
  return Object.entries(selection)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => `${id}:${qty}`)
    .join(",");
}

export function ticketsStepUrl(eventId: string, selection: Selection): string {
  const params = new URLSearchParams({ eventId });
  const tickets = serializeTickets(selection);
  if (tickets) params.set("tickets", tickets);
  return `${ROUTES.CHECKOUT}?${params.toString()}`;
}

export function bookingUrl(eventId: string, bookingId: string): string {
  return `${ROUTES.CHECKOUT}?${new URLSearchParams({ eventId, bookingId }).toString()}`;
}

/**
 * Re-validates the quantities from the URL against the freshly loaded event.
 * Returns what is actually allowed plus human-readable notices for anything changed.
 */
export function reconcileRequest(
  tiers: NormalizedTicketType[],
  requested: Selection,
  now: number,
  eventClosed: boolean
): { selection: Selection; notices: string[] } {
  const selection = sanitizeSelection(tiers, requested, now, eventClosed);
  const notices: string[] = [];
  const byId = new Map(tiers.map((t) => [t.id, t]));

  for (const [id, wanted] of Object.entries(requested)) {
    const tier = byId.get(id);
    if (!tier) {
      notices.push("A ticket type in this link no longer exists, so it was removed.");
      continue;
    }
    const status = getTierStatus(tier, now, eventClosed);
    if (status !== "on-sale") {
      notices.push(`${tier.name} was removed: ${TIER_STATUS_LABEL[status].toLowerCase()}.`);
      continue;
    }
    const got = selection[id] ?? 0;
    if (got < wanted) {
      // Say which limit actually applied.
      const byStock = got >= tier.availableQuantity && tier.availableQuantity < wanted;
      const reason = byStock
        ? `only ${tier.availableQuantity} available`
        : `limit of ${MAX_TICKETS_PER_ORDER} tickets per order`;
      notices.push(
        got === 0
          ? `${tier.name} was removed (${reason}).`
          : `${tier.name} was reduced to ${got} (${reason}).`
      );
    }
  }
  return { selection, notices };
}

export const formatTaka = (n: number): string =>
  `৳${Math.round(n).toLocaleString("en-US")}`;

export function isEventClosed(
  event: { status: string; endAt: string },
  now: number
): boolean {
  return (
    event.status !== "PUBLISHED" ||
    (Boolean(event.endAt) && new Date(event.endAt).getTime() < now)
  );
}

/** Random key for the Idempotency-Key header (works on non-secure origins too). */
export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function loginUrlFor(path: string): string {
  return `/login?next=${encodeURIComponent(path)}`;
}
