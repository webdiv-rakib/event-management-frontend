import { z } from "zod";
import { formatLongDate, formatTime, getEventZone } from "@/lib/event-detail-format";
import { isEventOver } from "@/lib/tickets";
import type { Order, Ticket } from "@/types/ticket";

export const REFUND_REASON_MIN = 10;
export const REFUND_REASON_MAX = 500;

export const refundSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(REFUND_REASON_MIN, `Please give a reason (at least ${REFUND_REASON_MIN} characters).`)
    .max(REFUND_REASON_MAX, `Keep the reason under ${REFUND_REASON_MAX} characters.`),
  confirm: z.boolean().refine((v) => v === true, {
    message: "Please confirm that you understand this cancels the whole booking.",
  }),
});
export type RefundFormValues = z.infer<typeof refundSchema>;

export type RefundBlockCode =
  | "existing-request"
  | "booking-closed"
  | "checked-in"
  | "event-ended"
  | "past-cutoff";

export type RefundEligibility =
  | { ok: true }
  | { ok: false; code: RefundBlockCode; reason: string };

const REQUEST_LABEL = {
  PENDING: "is pending",
  APPROVED: "was approved",
  REJECTED: "was rejected",
  REFUNDED: "is already refunded",
} as const;

/**
 * Client-side pre-check so the user gets a clear reason before sending. The
 * server still decides: whatever it answers is shown as-is. The cutoff comes
 * from the API only (`refundCutoffAt`); nothing is hardcoded here.
 */
export function getRefundEligibility(
  order: Order,
  tickets: Ticket[],
  now: number
): RefundEligibility {
  if (order.refundStatus) {
    return {
      ok: false,
      code: "existing-request",
      reason: `A refund request for this booking ${REQUEST_LABEL[order.refundStatus]}, so you cannot send another.`,
    };
  }
  if (order.status !== "CONFIRMED") {
    return {
      ok: false,
      code: "booking-closed",
      reason: "This booking is already cancelled or refunded.",
    };
  }
  if (tickets.some((t) => t.status === "CANCELLED" || t.status === "REFUNDED")) {
    return {
      ok: false,
      code: "booking-closed",
      reason: "This booking already has cancelled tickets.",
    };
  }
  if (tickets.some((t) => t.status === "CHECKED_IN")) {
    return {
      ok: false,
      code: "checked-in",
      reason: "A ticket in this booking was already checked in, so it cannot be refunded.",
    };
  }
  if (tickets.some((t) => isEventOver(t, now))) {
    return { ok: false, code: "event-ended", reason: "This event has ended, so it can no longer be refunded." };
  }
  if (order.refundCutoffAt) {
    const cutoff = new Date(order.refundCutoffAt).getTime();
    if (!Number.isNaN(cutoff) && cutoff < now) {
      const zone = getEventZone({ timezone: tickets[0]?.event.timezone ?? "" });
      return {
        ok: false,
        code: "past-cutoff",
        reason: `The refund window closed on ${formatLongDate(order.refundCutoffAt, zone)}, ${formatTime(order.refundCutoffAt, zone)}.`,
      };
    }
  }
  return { ok: true };
}

/** Policy line for the modal: API cutoff and text only, never a hardcoded window. */
export function describePolicy(order: Order, zone: string): string[] {
  const lines: string[] = [];
  if (order.refundPolicy) lines.push(order.refundPolicy);
  if (order.refundCutoffAt) {
    lines.push(
      `Refund requests close on ${formatLongDate(order.refundCutoffAt, zone)}, ${formatTime(order.refundCutoffAt, zone)}.`
    );
  } else {
    lines.push("The organizer's refund policy applies. No cutoff time was provided for this booking.");
  }
  return lines;
}
