import { ApiError, axiosInstance } from "@/lib/axios";
import { bookingSource } from "@/lib/data-mode";
import { toNumber } from "@/lib/event-normalize";
import { publicEventService } from "@/services/public-event.service";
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
 *   POST /bookings               { eventId, items, promoCode? } + Idempotency-Key header
 *   GET  /bookings/:id           owner only
 *   PATCH /bookings/:id/cancel   unpaid bookings only
 *   POST /promo-codes/validate   { code, eventId, amount } -> { code, discountAmount }
 *   POST /payments/initiate      { bookingId } -> { checkoutUrl }
 * A promo code can only be used while creating the booking. The API cannot add
 * one to an existing booking or remove it.
 */
const PATHS = {
  bookings: "/bookings",
  booking: (id: string) => `/bookings/${id}`,
  cancelBooking: (id: string) => `/bookings/${id}/cancel`,
  myBookings: "/bookings/my-bookings",
  validatePromo: "/promo-codes/validate",
  initiatePayment: "/payments/initiate",
} as const;

/** False when the promo code is fixed once the booking exists (real API). */
export const canEditBookingPromo = (): boolean => bookingSource() !== "api";
export const canCancelBooking = (): boolean => bookingSource() === "api";

/** Only one unpaid booking per event is allowed. This one is in the way of a new one. */
class PendingBookingError extends ApiError {
  constructor(public readonly bookingId: string) {
    super(409, "You already have an unpaid booking for this event. Pay for it or cancel it first.");
  }
}

async function findPendingBookingId(eventId: string): Promise<string | null> {
  const { data } = await axiosInstance.get<ApiResponse<{ bookings: ApiBooking[] }>>(
    PATHS.myBookings,
    { params: { status: "PENDING", limit: 100 } }
  );
  return data.data.bookings.find((item) => item.eventId === eventId)?.id ?? null;
}

/** GET /bookings/:id has only promoCodeId, POST /bookings also has the code. */
function promoLabel(raw: ApiBooking): string | null {
  if (typeof raw.promoCode === "string") return raw.promoCode;
  return raw.promoCode?.code ?? (raw.promoCodeId ? "Promo code" : null);
}

function normalizeBooking(raw: ApiBooking): Booking {
  const items = (raw.items ?? []).map((item) => {
    const quantity = toNumber(item.quantity) ?? 0;
    const unitPrice = toNumber(item.unitPrice) ?? 0;
    return {
      ticketTypeId: item.ticketTypeId,
      ticketTypeName: item.ticketTypeName ?? "Ticket",
      quantity,
      unitPrice,
      lineTotal: toNumber(item.lineTotal) ?? toNumber(item.subtotal) ?? unitPrice * quantity,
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
    expiresAt: raw.expiresAt ?? raw.reservedUntil ?? null,
    items,
    subtotal,
    discountAmount,
    serviceFee,
    totalAmount:
      toNumber(raw.totalAmount) ??
      Math.max(subtotal - discountAmount, 0) + (serviceFee ?? 0),
    promoCode: promoLabel(raw),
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
  if (error instanceof PendingBookingError) {
    return { kind: "pending-booking", message: error.message, bookingId: error.bookingId };
  }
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
    if (bookingSource() === "demo") {
      const detail = await publicEventService.getEventDetail(input.eventId);
      if (!detail.available) throw new ApiError(404, "We could not find this event.");
      return normalizeBooking((await import("@/demo/api")).createBooking(input, detail.event));
    }
    try {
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
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.statusCode === 409 &&
        error.message.toLowerCase().includes("pending booking")
      ) {
        const pendingId = await findPendingBookingId(input.eventId).catch(() => null);
        if (pendingId) throw new PendingBookingError(pendingId);
      }
      throw error;
    }
  },

  /** Releases the reserved tickets of an unpaid booking. */
  async cancelBooking(bookingId: string): Promise<void> {
    await axiosInstance.patch(PATHS.cancelBooking(bookingId));
  },

  async getBooking(id: string): Promise<Booking> {
    if (bookingSource() === "demo") {
      return normalizeBooking((await import("@/demo/api")).getBooking(id));
    }
    const { data } = await axiosInstance.get<ApiResponse<ApiBooking>>(
      PATHS.booking(id)
    );
    return normalizeBooking(data.data);
  },

  async validatePromo(input: ValidatePromoInput): Promise<PromoValidation> {
    // Without a booking, price the preview from the event's tiers.
    let subtotal: number | null = null;
    if (!input.bookingId) {
      const detail = await publicEventService.getEventDetail(input.eventId);
      if (detail.available) {
        subtotal = (input.items ?? []).reduce((sum, line) => {
          const tier = detail.event.ticketTypes.find((t) => t.id === line.ticketTypeId);
          return sum + (tier ? tier.price * line.quantity : 0);
        }, 0);
      }
    }
    if (bookingSource() === "demo") {
      return (await import("@/demo/api")).validatePromo(input, subtotal);
    }
    if (!subtotal) {
      throw new ApiError(400, "A promo code cannot be used for this order.");
    }
    const { data } = await axiosInstance.post<
      ApiResponse<{ code?: string; discountAmount?: number | string }>
    >(PATHS.validatePromo, {
      code: input.code,
      eventId: input.eventId,
      amount: subtotal,
    });
    return {
      code: data.data.code ?? input.code,
      discountAmount: toNumber(data.data.discountAmount) ?? 0,
    };
  },

  async removePromo(bookingId: string): Promise<Booking> {
    if (bookingSource() === "demo") {
      return normalizeBooking((await import("@/demo/api")).removePromo(bookingId));
    }
    throw new ApiError(400, "A promo code cannot be removed from a booking.");
  },

  /** Starts payment and returns the https gateway URL to redirect to. */
  async initiatePayment(bookingId: string): Promise<string> {
    if (bookingSource() === "demo") {
      // Demo mode: no gateway. Only our own success page path is accepted here;
      // real gateway URLs still go through parseGatewayUrl (https only) below.
      const path = await (await import("@/demo/api")).initiatePayment(bookingId);
      if (!path.startsWith("/payment/")) throw new ApiError(502, "Demo payment failed.");
      return path;
    }
    const { data } = await axiosInstance.post<
      ApiResponse<{ checkoutUrl?: string | null }>
    >(PATHS.initiatePayment, { bookingId });
    const url = parseGatewayUrl(data.data.checkoutUrl);
    if (!url) {
      throw new ApiError(502, "We received an invalid payment link. Please try again.");
    }
    return url;
  },
};
