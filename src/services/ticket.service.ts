import { axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import { bookingSource } from "@/lib/data-mode";
import { fetchAllPages } from "@/lib/fetch-pages";
import type { ApiResponse, PaginationMeta } from "@/types";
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
 *   GET  /tickets/my             all tickets of the user, each with its signed qrToken
 *   GET  /bookings/my-bookings   { bookings, pagination }
 *   GET  /refunds/my-refunds     refund requests, joined to bookings and tickets here
 *   POST /refunds/request        { bookingId, reason } (whole booking)
 * The qrToken is used exactly as received.
 */
const PATHS = {
  myTickets: "/tickets/my",
  myOrders: "/bookings/my-bookings",
  myRefunds: "/refunds/my-refunds",
  requestRefund: "/refunds/request",
} as const;

const TICKET_STATUSES: readonly TicketStatus[] = [
  "VALID",
  "CHECKED_IN",
  "CANCELLED",
  "REFUNDED",
];
/** API refund status -> what the attendee sees. FAILED is retried by an admin. */
const REFUND_STATUS_MAP: Record<string, RefundStatus> = {
  PENDING: "PENDING",
  REQUESTED: "PENDING",
  APPROVED: "APPROVED",
  PROCESSING: "APPROVED",
  FAILED: "APPROVED",
  REJECTED: "REJECTED",
  COMPLETED: "REFUNDED",
  REFUNDED: "REFUNDED",
};

function toRefundStatus(value: string | null | undefined): RefundStatus | null {
  return (value && REFUND_STATUS_MAP[value]) || null;
}

interface ApiMyRefund {
  bookingId: string;
  status: string;
  amount?: number | string | null;
  adminNote?: string | null;
}

/** The latest refund request of each booking (the API returns newest first). */
async function loadRefunds(): Promise<Map<string, ApiMyRefund>> {
  const rows = await fetchAllPages(async (page, limit) => {
    const { data } = await axiosInstance.get<ApiResponse<ApiMyRefund[]>>(
      PATHS.myRefunds,
      { params: { page, limit } }
    );
    return { rows: data.data ?? [], meta: data.meta };
  });
  const latest = new Map<string, ApiMyRefund>();
  for (const row of rows) {
    if (!latest.has(row.bookingId)) latest.set(row.bookingId, row);
  }
  return latest;
}

const ORDER_STATUSES: readonly OrderStatus[] = ["CONFIRMED", "CANCELLED", "REFUNDED"];

function clean(value: string | null | undefined): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text : null;
}

/** Returns null for rows that cannot be shown safely (no id / unknown status). */
export function normalizeTicket(raw: ApiTicket): Ticket | null {
  if (!raw || typeof raw.id !== "string" || !raw.id) return null;
  let status = (raw.status === "USED" ? "CHECKED_IN" : raw.status) as TicketStatus;
  if (!TICKET_STATUSES.includes(status)) return null;
  // A refunded booking makes its tickets refunded, whatever the ticket row says.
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
    checkedInAt: clean(raw.checkedInAt) ?? clean(raw.usedAt),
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
  // A booking with an open or partial refund is still a paid purchase.
  const paid = raw.status === "REFUND_REQUESTED" || raw.status === "PARTIALLY_REFUNDED";
  let status = (paid ? "CONFIRMED" : raw.status) as OrderStatus;
  if (toRefundStatus(raw.refundStatus) === "REFUNDED") status = "REFUNDED";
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
    const { data } = await axiosInstance.post<ApiResponse<{ status?: string }>>(
      PATHS.requestRefund,
      { bookingId, reason }
    );
    return toRefundStatus(data.data?.status) ?? "PENDING";
  },

  async getMyTickets(): Promise<Ticket[]> {
    const source = bookingSource();
    if (source === "off") return [];
    if (source === "demo") {
      const rows = (await import("@/demo/api")).getMyTickets();
      return rows.map(normalizeTicket).filter((t): t is Ticket => t !== null);
    }
    const [{ data }, refunds] = await Promise.all([
      axiosInstance.get<ApiResponse<ApiTicket[]>>(PATHS.myTickets),
      loadRefunds(),
    ]);
    const rows = (data.data ?? []).map((row) => ({
      ...row,
      refundStatus: toRefundStatus(refunds.get(row.bookingId ?? "")?.status),
    }));
    return rows.map(normalizeTicket).filter((t): t is Ticket => t !== null);
  },

  async getMyOrders(): Promise<Order[]> {
    const source = bookingSource();
    if (source === "off") return [];
    if (source === "demo") {
      const rows = (await import("@/demo/api")).getMyOrders();
      return rows.map(normalizeOrder).filter((o): o is Order => o !== null);
    }
    const [bookings, refunds] = await Promise.all([
      fetchAllPages(async (page, limit) => {
        const { data } = await axiosInstance.get<
          ApiResponse<{ bookings: ApiOrder[]; pagination: PaginationMeta }>
        >(PATHS.myOrders, { params: { page, limit } });
        return { rows: data.data.bookings, meta: data.data.pagination };
      }),
      loadRefunds(),
    ]);
    // A booking that was cancelled before payment was never an order.
    const purchases = bookings.filter((row) => row.status !== "CANCELLED" || row.confirmedAt);
    const rows = purchases.map((row) => {
      const refund = refunds.get(row.id ?? "");
      return {
        ...row,
        refundStatus: refund?.status,
        refundAmount: refund?.amount,
        refundNote: refund?.adminNote,
      };
    });
    return rows.map(normalizeOrder).filter((o): o is Order => o !== null);
  },
};
