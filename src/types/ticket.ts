/**
 * Attendee ticket types. The backend ticket API is not merged yet, so every
 * shape here is an assumption (see src/services/ticket.service.ts).
 */

export type TicketStatus = "VALID" | "CHECKED_IN" | "CANCELLED" | "REFUNDED";

export interface TicketEvent {
  id: string | null;
  title: string;
  startAt: string | null;
  endAt: string | null;
  timezone: string | null;
  venueName: string | null;
  city: string | null;
  isOnline: boolean;
}

export interface Ticket {
  id: string;
  /** Human readable ticket ID, e.g. "TKT-7F3A-92C1". Falls back to `id`. */
  ticketNumber: string;
  status: TicketStatus;
  /** Signed token from the API. Rendered as the QR as-is; never built on the client. */
  qrToken: string | null;
  bookingId: string | null;
  tierName: string;
  holderName: string | null;
  checkedInAt: string | null;
  event: TicketEvent;
}

export type OrderStatus = "CONFIRMED" | "CANCELLED" | "REFUNDED";

export interface Order {
  id: string;
  /** Shown to the user, e.g. "ES-24817". Falls back to a short id. */
  orderNumber: string;
  status: OrderStatus;
  createdAt: string | null;
  eventTitle: string;
  quantity: number;
  totalAmount: number;
}

/** Raw API shapes: everything optional, numbers may be strings. */
export interface ApiTicket {
  id?: string;
  /** BE-15 field name. `ticketNumber` is read only as a fallback. */
  ticketCode?: string | null;
  ticketNumber?: string | null;
  status?: string;
  /** Refund state when the ticket row carries it. */
  refundStatus?: string | null;
  booking?: { status?: string | null; refundStatus?: string | null } | null;
  qrToken?: string | null;
  qrCode?: string | null;
  bookingId?: string | null;
  tierName?: string | null;
  ticketType?: { name?: string | null } | null;
  holderName?: string | null;
  checkedInAt?: string | null;
  event?: {
    id?: string | null;
    title?: string | null;
    startAt?: string | null;
    endAt?: string | null;
    timezone?: string | null;
    venueName?: string | null;
    city?: string | null;
    format?: string | null;
  } | null;
}

export interface ApiOrder {
  id?: string;
  bookingNumber?: string | null;
  status?: string;
  refundStatus?: string | null;
  createdAt?: string | null;
  totalAmount?: number | string | null;
  ticketCount?: number | string | null;
  items?: { quantity?: number | string | null }[] | null;
  event?: { title?: string | null } | null;
}
