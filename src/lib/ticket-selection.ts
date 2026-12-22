import { ROUTES } from "@/config/navigation";
import type { NormalizedTicketType } from "@/types/public-event";

export const MAX_TICKETS_PER_ORDER = 10;

export type TierStatus =
  | "on-sale"
  | "sold-out"
  | "not-started"
  | "ended"
  | "unavailable"
  | "closed";

export type Selection = Record<string, number>;

export const TIER_STATUS_LABEL: Record<Exclude<TierStatus, "on-sale">, string> = {
  "sold-out": "Sold out",
  "not-started": "Sale not started",
  ended: "Sale ended",
  unavailable: "Not available",
  closed: "Sales closed",
};

/** Why a tier can or cannot be bought right now. */
export function getTierStatus(
  tier: NormalizedTicketType,
  now: number,
  eventClosed: boolean
): TierStatus {
  if (eventClosed) return "closed";
  if (tier.status !== "ACTIVE") return "unavailable";
  if (tier.saleStartsAt && new Date(tier.saleStartsAt).getTime() > now) {
    return "not-started";
  }
  if (tier.saleEndsAt && new Date(tier.saleEndsAt).getTime() < now) {
    return "ended";
  }
  if (tier.availableQuantity <= 0) return "sold-out";
  // Fewer tickets left than the minimum per booking: cannot be bought.
  if (tier.availableQuantity < tier.minPerBooking) return "sold-out";
  return "on-sale";
}

/** Most this tier can reach given stock, its own cap and the order cap. */
export function getTierMax(
  tier: NormalizedTicketType,
  otherTicketsInOrder: number
): number {
  return Math.max(
    Math.min(
      tier.availableQuantity,
      tier.maxPerBooking,
      MAX_TICKETS_PER_ORDER - otherTicketsInOrder
    ),
    0
  );
}

/**
 * Clamps raw quantities to what is currently allowed. Run on every render
 * against the cached stock, so a refetch (or a live update later) can never
 * leave an impossible selection.
 */
export function sanitizeSelection(
  tiers: NormalizedTicketType[],
  raw: Selection,
  now: number,
  eventClosed: boolean
): Selection {
  const result: Selection = {};
  let used = 0;
  for (const tier of tiers) {
    const wanted = raw[tier.id] ?? 0;
    if (wanted <= 0 || getTierStatus(tier, now, eventClosed) !== "on-sale") {
      continue;
    }
    const qty = Math.min(wanted, getTierMax(tier, used));
    if (qty >= tier.minPerBooking) {
      result[tier.id] = qty;
      used += qty;
    }
  }
  return result;
}

export interface OrderLine {
  tier: NormalizedTicketType;
  quantity: number;
}

export function summarizeOrder(
  tiers: NormalizedTicketType[],
  selection: Selection
): { lines: OrderLine[]; count: number; subtotal: number } {
  const lines = tiers.flatMap((tier) => {
    const quantity = selection[tier.id] ?? 0;
    return quantity > 0 ? [{ tier, quantity }] : [];
  });
  return {
    lines,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: lines.reduce((sum, l) => sum + l.tier.price * l.quantity, 0),
  };
}

/**
 * Checkout link (FE-11 reads it): /checkout?eventId=<uuid>&tickets=<tierId>:<qty>,<tierId>:<qty>
 */
export function buildCheckoutHref(eventId: string, lines: OrderLine[]): string {
  const params = new URLSearchParams();
  params.set("eventId", eventId);
  params.set(
    "tickets",
    lines.map((l) => `${l.tier.id}:${l.quantity}`).join(",")
  );
  return `${ROUTES.CHECKOUT}?${params.toString()}`;
}
