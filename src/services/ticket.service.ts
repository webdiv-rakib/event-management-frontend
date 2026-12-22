import { axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import { bookingSource } from "@/lib/data-mode";
import type { ApiResponse } from "@/types";
import type {
  ApiOrder,
  RefundStatus,
  ApiTicket,
  Order,
  OrderStatus,
  Ticket,
  TicketStatus,
} from "@/types/ticket";

/**
 * ASSUMED ENDPOINTS (backend not merged; all paths live here only). Both are
 * scoped to the signed-in user by the server and gated by
 * NEXT_PUBLIC_BOOKING_API_ENABLED: when it is off nothing is requested (or demo data is used, see data-mode.ts).
 *
 *   GET /tickets/my     -> ApiResponse<ApiTicket[]>  (all of the user's tickets, no paging)
 *     ApiTicket: { id, ticketCode (BE-15; ticketNumber as fallback), status: VALID|CHECKED_IN|CANCELLED,
 *                  REFUNDED is derived from refundStatus / booking.status / booking.refundStatus,
 *                  qrToken (signed, from the server), bookingId, tierName | ticketType.name,
 *                  holderName, checkedInAt,
 *                  event: { id, title, startAt, endAt, timezone, venueName, city, format } }
 *   GET /bookings/my    -> ApiResponse<ApiOrder[]>   (order history)
 *     ApiOrder:  { id, bookingNumber, status, createdAt, totalAmount,
 *                  ticketCount | items[].quantity, event: { title } }
 *
 *     ApiOrder also carries (FE-13): refundStatus PENDING|APPROVED|REJECTED|REFUNDED (null/absent = none),
 *                  refundAmount, refundCutoffAt (ISO, last time a refund can be requested),
 *                  refundPolicy (text), refundNote (organizer's note on a decision)
 *   POST /bookings/:id/refund  { reason }  -> ApiResponse<{ refundStatus }>   (whole booking; PENDING on success)
 *     Refusals use the usual error shape; the server's `message` is shown to the user
 *     (409 request already exists, 403/400 not allowed, 410 window closed).
 *
 * The qrToken is used exactly as received (also read from `qrCode` if that is the field name).
 */
const PATHS = {
  myTickets: "/tickets/my",
  myOrders: "/bookings/my",
  requestRefund: (bookingId: string) => `/bookings/${bookingId}/refund`,
} as const;

const TICKET_STATUSES: readonly TicketStatus[] = [
  "VALID",
  "CHECKED_IN",
  "CANCELLED",
  "REFUNDED",
];
const REFUND_STATUSES: readonly RefundStatus[] = ["PENDING", "APPROVED", "REJECTED", "REFUNDED"];

function toRefundStatus(value: string | null | undefined): RefundStatus | null {
  return REFUND_STATUSES.includes(value as RefundStatus) ? (value as RefundStatus) : null;
}

const ORDER_STATUSES: readonly OrderStatus[] = ["CONFIRMED", "CANCELLED", "REFUNDED"];

function clean(value: string | null | undefined): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text : null;
}

/** Returns null for rows that cannot be shown safely (no id / unknown status). */
export function normalizeTicket(raw: ApiTicket): Ticket | null {
  if (!raw || typeof raw.id !== "string" || !raw.id) return null;
  let status = raw.status as TicketStatus;
  if (!TICKET_STATUSES.includes(status)) return null;
  // BE-15 has no REFUNDED ticket status: it comes from the booking or refund status.
  const refunded =
    raw.refundStatus === "REFUNDED" ||
    raw.booking?.refundStatus === "REFUNDED" ||
    raw.booking?.status === "REFUNDED";
  if (refunded) status = "REFUNDED";
  const event = raw.event ?? {};
  return {
    id: raw.id,
    ticketNumber: clean(raw.ticketCode) ?? clean(raw.ticketNumber) ?? raw.id,
    status,
    qrToken: clean(raw.qrToken) ?? clean(raw.qrCode),
    bookingId: clean(raw.bookingId),
    tierName: clean(raw.tierName) ?? clean(raw.ticketType?.name) ?? "Ticket",
    holderName: clean(raw.holderName),
    checkedInAt: clean(raw.checkedInAt),
    refundStatus: toRefundStatus(raw.refundStatus ?? raw.booking?.refundStatus),
    event: {
      id: clean(event.id),
      title: clean(event.title) ?? "Event",
      startAt: clean(event.startAt),
      endAt: clean(event.endAt),
      timezone: clean(event.timezone),
      venueName: clean(event.venueName),
      city: clean(event.city),
      isOnline: event.format === "ONLINE",
    },
  };
}

export function normalizeOrder(raw: ApiOrder): Order | null {
  if (!raw || typeof raw.id !== "string" || !raw.id) return null;
  let status = raw.status as OrderStatus;
  if (raw.refundStatus === "REFUNDED") status = "REFUNDED";
  // Pending / expired reservations are not purchases, so they are not history.
  if (!ORDER_STATUSES.includes(status)) return null;
  const fromItems = (raw.items ?? []).reduce(
    (sum, item) => sum + (toNumber(item.quantity) ?? 0),
    0
  );
  return {
    id: raw.id,
    orderNumber: clean(raw.bookingNumber) ?? raw.id.slice(0, 8).toUpperCase(),
    status,
    createdAt: clean(raw.createdAt),
    eventTitle: clean(raw.event?.title) ?? "Event",
    quantity: toNumber(raw.ticketCount) ?? fromItems,
    totalAmount: toNumber(raw.totalAmount) ?? 0,
    refundStatus: toRefundStatus(raw.refundStatus),
    refundAmount: toNumber(raw.refundAmount),
    refundCutoffAt: clean(raw.refundCutoffAt),
    refundPolicy: clean(raw.refundPolicy),
    refundNote: clean(raw.refundNote),
  };
}

export const ticketService = {
  /** Asks to cancel a whole booking and refund it. The server decides eligibility. */
  async requestRefund(bookingId: string, reason: string): Promise<RefundStatus> {
    if (bookingSource() === "demo") {
      const result = await (await import("@/demo/api")).requestRefund(bookingId, reason);
      return toRefundStatus(result.refundStatus) ?? "PENDING";
    }
    const { data } = await axiosInstance.post<ApiResponse<{ refundStatus?: string }>>(
      PATHS.requestRefund(bookingId),
      { reason }
    );
    return toRefundStatus(data.data?.refundStatus) ?? "PENDING";
  },

  async getMyTickets(): Promise<Ticket[]> {
    const source = bookingSource();
    if (source === "off") return [];
    if (source === "demo") {
      const rows = (await import("@/demo/api")).getMyTickets();
      return rows.map(normalizeTicket).filter((t): t is Ticket => t !== null);
    }
    const { data } = await axiosInstance.get<ApiResponse<ApiTicket[]>>(PATHS.myTickets);
    const rows = Array.isArray(data.data) ? data.data : [];
    return rows.map(normalizeTicket).filter((t): t is Ticket => t !== null);
  },

  async getMyOrders(): Promise<Order[]> {
    const source = bookingSource();
    if (source === "off") return [];
    if (source === "demo") {
      const rows = (await import("@/demo/api")).getMyOrders();
      return rows.map(normalizeOrder).filter((o): o is Order => o !== null);
    }
    const { data } = await axiosInstance.get<ApiResponse<ApiOrder[]>>(PATHS.myOrders);
    const rows = Array.isArray(data.data) ? data.data : [];
    return rows.map(normalizeOrder).filter((o): o is Order => o !== null);
  },
};
