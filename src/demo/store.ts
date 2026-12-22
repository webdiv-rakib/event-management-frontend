/**
 * Demo changes (purchases, reviews, refund requests) live in sessionStorage so a
 * refresh keeps them. If storage is blocked or full, an in-memory copy is used.
 */
import type { NormalizedEvent } from "@/types/public-event";

export interface DemoBooking {
  id: string;
  bookingNumber: string;
  eventId: string;
  /** Snapshot taken at booking time, so tickets can show the event without a lookup. */
  event: {
    title: string;
    startAt: string;
    endAt: string;
    timezone: string;
    venueName: string | null;
    city: string | null;
    format: NormalizedEvent["format"];
  };
  status: "PENDING" | "CONFIRMED" | "EXPIRED";
  createdAt: string;
  expiresAt: string;
  items: { ticketTypeId: string; ticketTypeName: string; quantity: number; unitPrice: number }[];
  promoCode: string | null;
  idempotencyKey: string | null;
}

export interface DemoReview {
  id: string;
  eventId: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: string;
}

export interface DemoRefund {
  status: "PENDING";
  reason: string;
  requestedAt: string;
}

export interface DemoState {
  v: 1;
  counter: number;
  bookings: Record<string, DemoBooking>;
  reviews: DemoReview[];
  /** Refund requests made in this session, by order id (seeded or purchased). */
  refunds: Record<string, DemoRefund>;
}

const KEY = "eventsphere_demo_state_v1";
const EMPTY = (): DemoState => ({ v: 1, counter: 0, bookings: {}, reviews: [], refunds: {} });
let memory: DemoState | null = null;

export function loadState(): DemoState {
  try {
    const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && parsed.v === 1) return (memory = parsed);
    }
  } catch {
    /* storage blocked or corrupt: fall through to memory */
  }
  return memory ?? (memory = EMPTY());
}

export function saveState(state: DemoState): void {
  memory = state;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* keep the in-memory copy */
  }
}

/** Name for tickets and reviews: the signed-in demo account, else a generic one. */
export function holderName(): string {
  try {
    const raw = window.sessionStorage.getItem("eventsphere_demo_user");
    const name = raw ? (JSON.parse(raw) as { name?: string }).name : null;
    if (name && name.trim()) return name.trim();
  } catch {
    /* ignore */
  }
  return "Demo Attendee";
}
