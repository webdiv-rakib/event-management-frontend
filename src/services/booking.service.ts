import { ApiError, axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import type { ApiResponse } from "@/types";
import type {
  ApiBooking,
  Booking,
  BookingErrorInfo,
  CreateBookingInput,
  PromoValidation,
  ValidatePromoInput,
} from "@/types/booking";

/**
 * Single switch for the booking flow. While it is not "true", no booking,
 * promo or payment request is ever made and /checkout shows "booking opens soon".
 */
export function isBookingApiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BOOKING_API_ENABLED === "true";
}

/**
 * ASSUMED ENDPOINTS (backend not merged; all paths live here only):
 *   POST   /bookings                { eventId, items:[{ticketTypeId, quantity}], promoCode? }
 *          header Idempotency-Key   -> ApiResponse<ApiBooking>  (status PENDING, expiresAt)
 *   GET    /bookings/:id            -> ApiResponse<ApiBooking>   (owner only)
 *   POST   /promos/validate         { code, eventId, bookingId?, items? }
 *                                   -> ApiResponse<{ code, discountAmount }>
 *          with bookingId the server attaches the code to the booking
 *   DELETE /bookings/:id/promo      -> ApiResponse<ApiBooking>   (removes the code)
 *   POST   /payments/initiate       { bookingId }
 *                                   -> ApiResponse<{ paymentUrl }> (also accepts redirectUrl / gatewayUrl)
 * Errors: 401 unauthorized, 404 not found, 409 sold out / promo used up,
 * 410 expired (booking or promo). The `message` is shown to the user.
 */
const PATHS = {
  bookings: "/bookings",
  booking: (id: string) => `/bookings/${id}`,
  bookingPromo: (id: string) => `/bookings/${id}/promo`,
  validatePromo: "/promos/validate",
  initiatePayment: "/payments/initiate",
} as const;

function normalizeBooking(raw: ApiBooking): Booking {
  const items = (raw.items ?? []).map((item) => {
    const quantity = toNumber(item.quantity) ?? 0;
    const unitPrice = toNumber(item.unitPrice) ?? 0;
    return {
      ticketTypeId: item.ticketTypeId,
      ticketTypeName: item.ticketTypeName ?? "Ticket",
      quantity,
      unitPrice,
      lineTotal: toNumber(item.lineTotal) ?? unitPrice * quantity,
    };
  });
  const subtotal =
    toNumber(raw.subtotal) ?? items.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountAmount = toNumber(raw.discountAmount) ?? 0;
  const fee = toNumber(raw.serviceFee);
  const serviceFee = fee !== null && fee > 0 ? fee : null;
  return {
    id: raw.id,
    bookingNumber: raw.bookingNumber ?? null,
    eventId: raw.eventId,
    status: raw.status,
    expiresAt: raw.expiresAt ?? null,
    items,
    subtotal,
    discountAmount,
    serviceFee,
    totalAmount:
      toNumber(raw.totalAmount) ??
      Math.max(subtotal - discountAmount, 0) + (serviceFee ?? 0),
    promoCode: raw.promoCode ?? null,
  };
}

/** Only https gateway URLs are accepted. */
export function parseGatewayUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Turns any thrown error into a user-facing message and a kind the UI can act on. */
export function describeBookingError(error: unknown): BookingErrorInfo {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) {
      return { kind: "unauthorized", message: "Your session has expired. Please sign in again." };
    }
    if (error.message === "Network Error" || error.statusCode === 0) {
      return { kind: "network", message: "Could not reach the server. Check your connection and try again." };
    }
    if (error.statusCode === 410) {
      return { kind: "expired", message: error.message || "This reservation has expired." };
    }
    if (error.statusCode === 409) {
      return { kind: "sold-out", message: error.message || "Some tickets are no longer available." };
    }
    if (error.statusCode === 404) {
      return { kind: "not-found", message: error.message || "We could not find this booking." };
    }
    return { kind: "other", message: error.message || "Something went wrong. Please try again." };
  }
  return { kind: "other", message: "Something went wrong. Please try again." };
}

export const bookingService = {
  async createBooking(input: CreateBookingInput): Promise<Booking> {
    const { data } = await axiosInstance.post<ApiResponse<ApiBooking>>(
      PATHS.bookings,
      {
        eventId: input.eventId,
        items: input.items,
        ...(input.promoCode ? { promoCode: input.promoCode } : {}),
      },
      { headers: { "Idempotency-Key": input.idempotencyKey } }
    );
    return normalizeBooking(data.data);
  },

  async getBooking(id: string): Promise<Booking> {
    const { data } = await axiosInstance.get<ApiResponse<ApiBooking>>(
      PATHS.booking(id)
    );
    return normalizeBooking(data.data);
  },

  async validatePromo(input: ValidatePromoInput): Promise<PromoValidation> {
    const { data } = await axiosInstance.post<
      ApiResponse<{ code?: string; discountAmount?: number | string }>
    >(PATHS.validatePromo, input);
    return {
      code: data.data.code ?? input.code,
      discountAmount: toNumber(data.data.discountAmount) ?? 0,
    };
  },

  async removePromo(bookingId: string): Promise<Booking> {
    const { data } = await axiosInstance.delete<ApiResponse<ApiBooking>>(
      PATHS.bookingPromo(bookingId)
    );
    return normalizeBooking(data.data);
  },

  /** Starts payment and returns the https gateway URL to redirect to. */
  async initiatePayment(bookingId: string): Promise<string> {
    const { data } = await axiosInstance.post<
      ApiResponse<{ paymentUrl?: string; redirectUrl?: string; gatewayUrl?: string }>
    >(PATHS.initiatePayment, { bookingId });
    const url = parseGatewayUrl(
      data.data.paymentUrl ?? data.data.redirectUrl ?? data.data.gatewayUrl
    );
    if (!url) {
      throw new ApiError(502, "We received an invalid payment link. Please try again.");
    }
    return url;
  },
};
