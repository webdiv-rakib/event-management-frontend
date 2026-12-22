/**
 * Demo "backend". Every function returns the same RAW shapes the assumed API
 * returns (strings for prices, status names, meta, ...), so the services still
 * run their normalizers. Loaded only through dynamic import when a service finds
 * its data source is "demo" (see src/lib/data-mode.ts).
 *
 * To remove the demo mode later: see the notes at the end of src/demo/README.md.
 */
import { ApiError } from "@/lib/axios";
import { DEMO_TOKEN_PREFIX } from "@/lib/data-mode";
import { toNumber } from "@/lib/event-normalize";
import type { PaginationMeta } from "@/types";
import type { ApiBooking, CreateBookingInput, ValidatePromoInput } from "@/types/booking";
import type { ApiEvent, NormalizedEvent, PublicEventsParams } from "@/types/public-event";
import type { ApiReview, ApiReviewsData, SubmitReviewInput } from "@/types/review";
import type { ApiOrder, ApiTicket } from "@/types/ticket";
import { buildEvents, buildReviews, eventId } from "@/demo/seed";
import { holderName, loadState, saveState, type DemoBooking } from "@/demo/store";

const HOUR = 36e5;
const DAY = 24 * HOUR;
export const RESERVATION_MS = 10 * 60 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* ----------------------------- events ----------------------------- */

interface Row {
  event: ApiEvent;
  featured: boolean;
}

function allRows(): Row[] {
  const state = loadState();
  const now = Date.now();
  const sold = new Map<string, number>();
  const held = new Map<string, number>();
  for (const b of Object.values(state.bookings)) {
    const live = b.status === "PENDING" && new Date(b.expiresAt).getTime() > now;
    for (const item of b.items) {
      if (b.status === "CONFIRMED") sold.set(item.ticketTypeId, (sold.get(item.ticketTypeId) ?? 0) + item.quantity);
      else if (live) held.set(item.ticketTypeId, (held.get(item.ticketTypeId) ?? 0) + item.quantity);
    }
  }
  return buildEvents().map(({ event, featured }) => ({
    featured,
    event: {
      ...event,
      ticketTypes: (event.ticketTypes ?? []).map((t) => ({
        ...t,
        soldQuantity: (toNumber(t.soldQuantity) ?? 0) + (sold.get(t.id ?? "") ?? 0),
        reservedQuantity: held.get(t.id ?? "") ?? 0,
      })),
    },
  }));
}

function minPrice(e: ApiEvent): number {
  const prices = (e.ticketTypes ?? []).map((t) => toNumber(t.price) ?? 0);
  return prices.length ? Math.min(...prices) : 0;
}
function maxPrice(e: ApiEvent): number {
  const prices = (e.ticketTypes ?? []).map((t) => toNumber(t.price) ?? 0);
  return prices.length ? Math.max(...prices) : 0;
}
function soldOf(e: ApiEvent): number {
  return (e.ticketTypes ?? []).reduce((s, t) => s + (toNumber(t.soldQuantity) ?? 0), 0);
}
const has = (text: string | null | undefined, q: string) => (text ?? "").toLowerCase().includes(q);

/** Behaves like the assumed GET /events: filters, sorts and pages on the "server". */
export function listEvents(params: PublicEventsParams): { data: ApiEvent[]; meta: PaginationMeta } {
  const now = Date.now();
  let rows = allRows().filter((r) => r.event.status === "PUBLISHED");
  const q = (params.search ?? "").trim().toLowerCase();
  const loc = (params.location ?? "").trim().toLowerCase();
  if (params.featured) rows = rows.filter((r) => r.featured);
  if (params.upcoming) rows = rows.filter((r) => new Date(r.event.startAt).getTime() > now);
  if (params.category) rows = rows.filter((r) => r.event.category?.slug === params.category);
  if (q) {
    rows = rows.filter(({ event: e }) =>
      [e.title, e.shortDescription, e.venueName, e.city, e.category?.name, (e as ApiEvent).organization?.name].some((f) => has(f, q))
    );
  }
  if (loc) rows = rows.filter(({ event: e }) => has(e.city, loc) || has(e.venueName, loc) || has(e.address, loc));
  if (params.dateFrom) rows = rows.filter((r) => r.event.startAt >= params.dateFrom!);
  if (params.dateTo) rows = rows.filter((r) => r.event.startAt <= params.dateTo!);
  if (params.priceType === "free") rows = rows.filter((r) => maxPrice(r.event) === 0);
  if (params.priceType === "paid") rows = rows.filter((r) => maxPrice(r.event) > 0);
  if (params.minPrice !== undefined) rows = rows.filter((r) => maxPrice(r.event) >= params.minPrice!);
  if (params.maxPrice !== undefined) rows = rows.filter((r) => minPrice(r.event) <= params.maxPrice!);

  const dir = params.sortOrder === "desc" ? -1 : 1;
  const sortBy = params.sortBy ?? "startAt";
  rows.sort((a, b) => {
    let diff = 0;
    if (sortBy === "price") diff = minPrice(a.event) - minPrice(b.event);
    else if (sortBy === "popularity") diff = soldOf(a.event) - soldOf(b.event);
    else if (sortBy === "title") diff = a.event.title.localeCompare(b.event.title);
    else diff = a.event.startAt.localeCompare(b.event.startAt);
    return diff * dir || a.event.startAt.localeCompare(b.event.startAt);
  });

  const limit = Math.max(1, params.limit ?? 12);
  const total = rows.length;
  const totalPages = Math.ceil(total / limit);
  const page = Math.max(1, params.page ?? 1);
  const slice = rows.slice((page - 1) * limit, page * limit).map((r) => r.event);
  return { data: slice, meta: { page, limit, total, totalPages } };
}

export function getEvent(id: string): ApiEvent | null {
  return allRows().find((r) => r.event.id === id)?.event ?? null;
}

/* ----------------------------- bookings ----------------------------- */

const PROMOS: Record<string, { percent: number; expired?: boolean }> = {
  HEXA10: { percent: 10 },
  EXPIRED10: { percent: 10, expired: true },
};

function promoDiscount(code: string, subtotal: number): number {
  const promo = PROMOS[code.trim().toUpperCase()];
  if (!promo) throw new ApiError(404, "That promo code is not valid.");
  if (promo.expired) throw new ApiError(410, "This promo code has expired.");
  return Math.round((subtotal * promo.percent) / 100);
}

function subtotalOf(items: DemoBooking["items"]): number {
  return items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
}

function toApiBooking(b: DemoBooking): ApiBooking {
  const subtotal = subtotalOf(b.items);
  const discount = b.promoCode ? promoDiscount(b.promoCode, subtotal) : 0;
  const expired = b.status === "PENDING" && new Date(b.expiresAt).getTime() <= Date.now();
  return {
    id: b.id,
    bookingNumber: b.bookingNumber,
    eventId: b.eventId,
    status: expired ? "EXPIRED" : b.status,
    expiresAt: b.expiresAt,
    items: b.items.map((i) => ({
      ticketTypeId: i.ticketTypeId,
      ticketTypeName: i.ticketTypeName,
      quantity: i.quantity,
      unitPrice: i.unitPrice.toFixed(2),
      lineTotal: (i.unitPrice * i.quantity).toFixed(2),
    })),
    subtotal: subtotal.toFixed(2),
    discountAmount: discount.toFixed(2),
    serviceFee: null,
    totalAmount: (Math.max(subtotal - discount, 0)).toFixed(2),
    promoCode: b.promoCode,
  };
}

function findBooking(id: string): DemoBooking {
  const b = loadState().bookings[id];
  if (!b) throw new ApiError(404, "We could not find this booking.");
  return b;
}

/** Stock left for a tier right now, counting this session's purchases and live holds. */
function remainingFor(event: NormalizedEvent, tierIdValue: string, ignoreBookingId?: string): number {
  const tier = getEvent(event.id)?.ticketTypes?.find((t) => t.id === tierIdValue);
  if (!tier) return 0;
  const total = toNumber(tier.totalQuantity) ?? 0;
  const sold = toNumber(tier.soldQuantity) ?? 0;
  const held = toNumber(tier.reservedQuantity) ?? 0;
  const own = ignoreBookingId
    ? (loadState().bookings[ignoreBookingId]?.items.find((i) => i.ticketTypeId === tierIdValue)?.quantity ?? 0)
    : 0;
  return Math.max(total - sold - held + own, 0);
}

export function createBooking(input: CreateBookingInput, event: NormalizedEvent): ApiBooking {
  const state = loadState();
  if (input.idempotencyKey) {
    const existing = Object.values(state.bookings).find((b) => b.idempotencyKey === input.idempotencyKey);
    if (existing) return toApiBooking(existing);
  }
  const now = Date.now();
  if (event.status !== "PUBLISHED" || new Date(event.endAt).getTime() < now) {
    throw new ApiError(409, "This event is no longer on sale.");
  }
  const items: DemoBooking["items"] = [];
  for (const line of input.items) {
    const tier = event.ticketTypes.find((t) => t.id === line.ticketTypeId);
    if (!tier || line.quantity < 1) throw new ApiError(409, "One of the selected tickets is no longer available.");
    const starts = tier.saleStartsAt ? new Date(tier.saleStartsAt).getTime() : 0;
    const ends = tier.saleEndsAt ? new Date(tier.saleEndsAt).getTime() : Infinity;
    if (now < starts || now > ends) throw new ApiError(409, `${tier.name} is not on sale right now.`);
    if (line.quantity > remainingFor(event, tier.id)) {
      throw new ApiError(409, `Only ${remainingFor(event, tier.id)} ${tier.name} ticket(s) left.`);
    }
    items.push({ ticketTypeId: tier.id, ticketTypeName: tier.name, quantity: line.quantity, unitPrice: tier.price });
  }
  if (items.length === 0) throw new ApiError(409, "Choose at least one ticket.");
  state.counter += 1;
  const id = `demo-bk-${Date.now().toString(36)}${state.counter}`;
  const booking: DemoBooking = {
    id,
    bookingNumber: `DM-${2000 + state.counter}`,
    eventId: event.id,
    event: {
      title: event.title,
      startAt: event.startAt,
      endAt: event.endAt,
      timezone: event.timezone,
      venueName: event.venueName ?? null,
      city: event.city ?? null,
      format: event.format,
    },
    status: "PENDING",
    createdAt: iso(now),
    expiresAt: iso(now + RESERVATION_MS),
    items,
    promoCode: null,
    idempotencyKey: input.idempotencyKey || null,
  };
  if (input.promoCode) {
    promoDiscount(input.promoCode, subtotalOf(items)); // throws a clear error if invalid
    booking.promoCode = input.promoCode.trim().toUpperCase();
  }
  state.bookings[id] = booking;
  saveState(state);
  return toApiBooking(booking);
}

export function getBooking(id: string): ApiBooking {
  return toApiBooking(findBooking(id));
}

/** Without a bookingId it only previews the discount; with one it attaches the code. */
export function validatePromo(
  input: ValidatePromoInput,
  previewSubtotal: number | null
): { code: string; discountAmount: number } {
  const code = input.code.trim().toUpperCase();
  if (input.bookingId) {
    const state = loadState();
    const booking = findBooking(input.bookingId);
    const discount = promoDiscount(code, subtotalOf(booking.items));
    state.bookings[booking.id] = { ...booking, promoCode: code };
    saveState(state);
    return { code, discountAmount: discount };
  }
  return { code, discountAmount: promoDiscount(code, previewSubtotal ?? 0) };
}

export function removePromo(bookingId: string): ApiBooking {
  const state = loadState();
  const booking = findBooking(bookingId);
  state.bookings[bookingId] = { ...booking, promoCode: null };
  saveState(state);
  return toApiBooking(state.bookings[bookingId]);
}

/**
 * Demo payment: no gateway, no money. Confirms the booking and returns OUR OWN
 * success page path (the service accepts only that path in demo mode).
 */
export async function initiatePayment(bookingId: string): Promise<string> {
  await delay(700);
  const state = loadState();
  const booking = findBooking(bookingId);
  if (toApiBooking(booking).status === "EXPIRED") throw new ApiError(410, "This reservation has expired.");
  if (booking.status === "PENDING") {
    state.bookings[bookingId] = { ...booking, status: "CONFIRMED" };
    saveState(state);
  }
  return `/payment/success?bookingId=${encodeURIComponent(bookingId)}`;
}

/* ------------------- tickets, orders, refunds (demo user) ------------------- */

interface SeedOrder {
  n: number;
  event: number;
  status: "CONFIRMED" | "CANCELLED" | "REFUNDED";
  qty: number;
  tier: string;
  amount: number;
  ticketStatus: "VALID" | "CHECKED_IN" | "CANCELLED";
  refundStatus?: "PENDING" | "APPROVED" | "REJECTED" | "REFUNDED";
  refundNote?: string;
  refundAmount?: number;
  /** Days before the event start that refunds close. undefined = the API gives no cutoff. */
  cutoffDays?: number;
  policy?: string;
  createdDaysAgo: number;
}

const SEED_ORDERS: SeedOrder[] = [
  { n: 1001, event: 1, status: "CONFIRMED", qty: 2, tier: "General Admission", amount: 3000, ticketStatus: "VALID", cutoffDays: 2, policy: "Demo policy: full refund until the cutoff. Fees are not refundable.", createdDaysAgo: 3 },
  { n: 1002, event: 2, status: "CONFIRMED", qty: 1, tier: "Standard", amount: 900, ticketStatus: "VALID", createdDaysAgo: 2 },
  { n: 1003, event: 22, status: "CONFIRMED", qty: 1, tier: "Participant", amount: 530, ticketStatus: "VALID", cutoffDays: 2, createdDaysAgo: 20 },
  { n: 1004, event: 24, status: "CONFIRMED", qty: 1, tier: "Delegate", amount: 1800, ticketStatus: "CHECKED_IN", cutoffDays: 2, createdDaysAgo: 70 },
  { n: 1005, event: 26, status: "CONFIRMED", qty: 1, tier: "Participant", amount: 400, ticketStatus: "CHECKED_IN", cutoffDays: 2, createdDaysAgo: 8 },
  { n: 1006, event: 7, status: "CANCELLED", qty: 1, tier: "General", amount: 700, ticketStatus: "CANCELLED", createdDaysAgo: 6 },
  { n: 1007, event: 3, status: "CONFIRMED", qty: 1, tier: "Workshop Seat", amount: 1200, ticketStatus: "VALID", refundStatus: "PENDING", cutoffDays: 2, createdDaysAgo: 4 },
  { n: 1008, event: 8, status: "CONFIRMED", qty: 1, tier: "Runner", amount: 200, ticketStatus: "VALID", refundStatus: "REJECTED", refundNote: "Demo note: refunds are not given after the bib has been collected.", cutoffDays: 2, createdDaysAgo: 5 },
  { n: 1009, event: 11, status: "CONFIRMED", qty: 1, tier: "Entry", amount: 500, ticketStatus: "VALID", refundStatus: "APPROVED", refundAmount: 450, cutoffDays: 2, createdDaysAgo: 5 },
  { n: 1010, event: 12, status: "REFUNDED", qty: 1, tier: "Brunch Seat", amount: 900, ticketStatus: "CANCELLED", refundStatus: "REFUNDED", refundAmount: 900, cutoffDays: 2, createdDaysAgo: 9 },
  { n: 1011, event: 10, status: "CONFIRMED", qty: 1, tier: "Walker", amount: 400, ticketStatus: "VALID", cutoffDays: 3, createdDaysAgo: 1 },
];

const REFUND_POLICY_DEFAULT = "Demo policy: refunds close before the event starts.";

function eventRow(n: number): ApiEvent {
  const row = allRows().find((r) => r.event.id === eventId(n));
  if (!row) throw new Error("demo seed event missing");
  return row.event;
}

interface Built {
  order: ApiOrder;
  tickets: ApiTicket[];
}

function ticketEvent(e: ApiEvent) {
  return { id: e.id, title: e.title, startAt: e.startAt, endAt: e.endAt, timezone: e.timezone, venueName: e.venueName ?? null, city: e.city ?? null, format: e.format };
}

function demoToken(code: string): string {
  return `${DEMO_TOKEN_PREFIX}${code}`;
}

function buildSeedOrders(): Built[] {
  const state = loadState();
  const name = holderName();
  return SEED_ORDERS.map((s) => {
    const e = eventRow(s.event);
    const orderId = `demo-ord-${s.n}`;
    const requested = state.refunds[orderId];
    const refundStatus = s.refundStatus ?? (requested ? requested.status : undefined);
    const start = new Date(e.startAt).getTime();
    const order: ApiOrder = {
      id: orderId,
      bookingNumber: `DM-${s.n}`,
      status: s.status,
      refundStatus: refundStatus ?? null,
      refundAmount: s.refundAmount ?? null,
      refundNote: s.refundNote ?? null,
      refundCutoffAt: s.cutoffDays !== undefined ? iso(start - s.cutoffDays * DAY) : null,
      refundPolicy: s.policy ?? REFUND_POLICY_DEFAULT,
      createdAt: iso(Date.now() - s.createdDaysAgo * DAY),
      totalAmount: s.amount.toFixed(2),
      ticketCount: s.qty,
      event: { title: e.title },
    };
    const tickets: ApiTicket[] = Array.from({ length: s.qty }, (_, k) => {
      const code = `DEMO-${s.n}-${String.fromCharCode(65 + k)}`;
      return {
        id: `demo-tk-${s.n}-${k + 1}`,
        ticketCode: code,
        status: s.ticketStatus,
        qrToken: demoToken(code),
        bookingId: orderId,
        tierName: s.tier,
        holderName: name,
        checkedInAt: s.ticketStatus === "CHECKED_IN" ? iso(Math.min(start + HOUR, Date.now() - HOUR)) : null,
        refundStatus: refundStatus ?? null,
        event: ticketEvent(e),
      };
    });
    return { order, tickets };
  });
}

/** Purchases made in this session (CONFIRMED demo bookings). */
function buildSessionOrders(): Built[] {
  const state = loadState();
  const name = holderName();
  return Object.values(state.bookings)
    .filter((b) => b.status === "CONFIRMED")
    .map((b) => {
      const subtotal = subtotalOf(b.items);
      const discount = b.promoCode ? promoDiscount(b.promoCode, subtotal) : 0;
      const start = new Date(b.event.startAt).getTime();
      const requested = state.refunds[b.id];
      const qty = b.items.reduce((s, i) => s + i.quantity, 0);
      const order: ApiOrder = {
        id: b.id,
        bookingNumber: b.bookingNumber,
        status: "CONFIRMED",
        refundStatus: requested ? requested.status : null,
        refundCutoffAt: iso(start - DAY),
        refundPolicy: REFUND_POLICY_DEFAULT,
        createdAt: b.createdAt,
        totalAmount: Math.max(subtotal - discount, 0).toFixed(2),
        ticketCount: qty,
        event: { title: b.event.title },
      };
      const tickets: ApiTicket[] = [];
      let k = 0;
      for (const item of b.items) {
        for (let q = 0; q < item.quantity; q += 1) {
          const code = `DEMO-${b.bookingNumber.replace("DM-", "")}-${String.fromCharCode(65 + k)}`;
          k += 1;
          tickets.push({
            id: `demo-tk-${b.id}-${k}`,
            ticketCode: code,
            status: "VALID",
            qrToken: demoToken(code),
            bookingId: b.id,
            tierName: item.ticketTypeName,
            holderName: name,
            checkedInAt: null,
            refundStatus: requested ? requested.status : null,
            event: { id: b.eventId, ...b.event },
          });
        }
      }
      return { order, tickets };
    });
}

function allBuilt(): Built[] {
  return [...buildSessionOrders().reverse(), ...buildSeedOrders()];
}

export function getMyTickets(): ApiTicket[] {
  return allBuilt().flatMap((b) => b.tickets);
}

export function getMyOrders(): ApiOrder[] {
  return allBuilt().map((b) => b.order);
}

export async function requestRefund(bookingId: string, reason: string): Promise<{ refundStatus: "PENDING" }> {
  await delay(600);
  const built = allBuilt().find((b) => b.order.id === bookingId);
  if (!built) throw new ApiError(404, "We could not find this booking.");
  if (built.order.refundStatus) throw new ApiError(409, "A refund request already exists for this booking.");
  if (built.order.status !== "CONFIRMED") throw new ApiError(400, "This booking cannot be refunded.");
  if (built.tickets.some((t) => t.status === "CHECKED_IN")) throw new ApiError(400, "A ticket in this booking was already checked in.");
  const end = new Date(built.tickets[0]?.event?.endAt ?? 0).getTime();
  if (end < Date.now()) throw new ApiError(400, "This event has ended.");
  const cutoff = built.order.refundCutoffAt ? new Date(built.order.refundCutoffAt).getTime() : null;
  if (cutoff !== null && cutoff < Date.now()) throw new ApiError(410, "The refund window has closed.");
  const state = loadState();
  state.refunds[bookingId] = { status: "PENDING", reason, requestedAt: iso(Date.now()) };
  saveState(state);
  return { refundStatus: "PENDING" };
}

/* ----------------------------- reviews ----------------------------- */

function allReviewsFor(id: string): (ApiReview & { rating: number })[] {
  const name = holderName();
  const seeded = buildReviews()
    .filter((r) => r.eventId === id)
    .map((r) => ({
      id: r.id,
      userId: r.isMine ? null : `demo-user-${r.id}`,
      isMine: r.isMine,
      authorName: r.isMine ? name : r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
    }));
  const mine = loadState()
    .reviews.filter((r) => r.eventId === id)
    .map((r) => ({
      id: r.id,
      userId: null,
      isMine: true,
      authorName: r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
    }));
  return [...mine, ...seeded].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getReviews(id: string, page: number, limit: number): { data: ApiReviewsData; meta: PaginationMeta } {
  const all = allReviewsFor(id);
  const count = all.length;
  const sum = all.reduce((s, r) => s + r.rating, 0);
  const breakdown: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const r of all) breakdown[String(r.rating)] += 1;
  const totalPages = Math.ceil(count / limit);
  return {
    data: {
      reviews: all.slice((page - 1) * limit, page * limit),
      averageRating: count ? (sum / count).toFixed(2) : null,
      totalReviews: count,
      ratingBreakdown: count ? breakdown : null,
      myReview: all.find((r) => r.isMine) ?? null,
    },
    meta: { page, limit, total: count, totalPages },
  };
}

export async function submitReview(id: string, input: SubmitReviewInput): Promise<void> {
  await delay(500);
  const event = getEvent(id);
  if (!event) throw new ApiError(404, "Event not found");
  if (new Date(event.endAt).getTime() > Date.now()) throw new ApiError(403, "Reviews open once the event has ended.");
  const attended = getMyTickets().some((t) => t.event?.id === id && (t.status === "VALID" || t.status === "CHECKED_IN"));
  if (!attended) throw new ApiError(403, "You can only review events you attended.");
  if (allReviewsFor(id).some((r) => r.isMine)) throw new ApiError(409, "You have already reviewed this event.");
  const state = loadState();
  state.counter += 1;
  state.reviews.push({
    id: `demo-rv-mine-${state.counter}`,
    eventId: id,
    rating: input.rating,
    comment: input.comment,
    authorName: holderName(),
    createdAt: iso(Date.now()),
  });
  saveState(state);
}

