/** Booking / checkout types (API calls: src/services/booking.service.ts). */

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUND_REQUESTED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export interface BookingItem {
  ticketTypeId: string;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Booking {
  id: string;
  bookingNumber: string | null;
  eventId: string;
  status: BookingStatus;
  /** ISO time the seat lock ends. null if the server did not send one. */
  expiresAt: string | null;
  items: BookingItem[];
  subtotal: number;
  discountAmount: number;
  /** null unless the API returns a service fee. */
  serviceFee: number | null;
  totalAmount: number;
  promoCode: string | null;
}

/** Booking as returned by the API: numbers may arrive as strings. */
export interface ApiBookingItem {
  ticketTypeId: string;
  ticketTypeName?: string | null;
  quantity: number | string;
  unitPrice?: number | string | null;
  lineTotal?: number | string | null;
  subtotal?: number | string | null;
}

export interface ApiBooking {
  id: string;
  bookingNumber?: string | null;
  eventId: string;
  status: BookingStatus;
  expiresAt?: string | null;
  reservedUntil?: string | null;
  items?: ApiBookingItem[];
  subtotal?: number | string | null;
  discountAmount?: number | string | null;
  serviceFee?: number | string | null;
  totalAmount?: number | string | null;
  promoCode?: string | { code: string } | null;
  promoCodeId?: string | null;
}

export interface CreateBookingInput {
  eventId: string;
  items: { ticketTypeId: string; quantity: number }[];
  promoCode?: string;
  /** Sent as an Idempotency-Key header so a repeated request cannot double-book. */
  idempotencyKey: string;
}

export interface ValidatePromoInput {
  code: string;
  eventId: string;
  /** When set, the server attaches the code to this booking. */
  bookingId?: string;
  /** Used for a price preview before a booking exists. */
  items?: { ticketTypeId: string; quantity: number }[];
}

export interface PromoValidation {
  code: string;
  discountAmount: number;
}

export type BookingErrorKind =
  | "unauthorized"
  | "pending-booking"
  | "sold-out"
  | "expired"
  | "not-found"
  | "network"
  | "other";

export interface BookingErrorInfo {
  kind: BookingErrorKind;
  message: string;
  /** The unpaid booking to finish or cancel (kind "pending-booking"). */
  bookingId?: string;
}
