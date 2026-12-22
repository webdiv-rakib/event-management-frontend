import type { BadgeVariant } from "@/components/ui/Badge";
import type { Order, OrderStatus, RefundStatus, Ticket, TicketStatus } from "@/types/ticket";

export type TicketTab = "upcoming" | "past" | "cancelled";

export const TICKET_TABS: readonly { id: TicketTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "cancelled", label: "Cancelled" },
];

/** An event is over once it has ended (or, with no end time, once it has started). */
export function isEventOver(ticket: Ticket, now: number): boolean {
  const end = ticket.event.endAt ?? ticket.event.startAt;
  if (!end) return false;
  const time = new Date(end).getTime();
  return Number.isNaN(time) ? false : time < now;
}

/** APPROVED and REFUNDED mean the booking is cancelled: no QR, no pass. */
export function isRefundClosed(status: RefundStatus | null): boolean {
  return status === "APPROVED" || status === "REFUNDED";
}

export function tabOf(ticket: Ticket, now: number): TicketTab {
  if (
    ticket.status === "CANCELLED" ||
    ticket.status === "REFUNDED" ||
    isRefundClosed(ticket.refundStatus)
  ) {
    return "cancelled";
  }
  return isEventOver(ticket, now) ? "past" : "upcoming";
}

function startTime(ticket: Ticket): number {
  const time = ticket.event.startAt ? new Date(ticket.event.startAt).getTime() : NaN;
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

export function groupTickets(
  tickets: Ticket[],
  now: number
): Record<TicketTab, Ticket[]> {
  const groups: Record<TicketTab, Ticket[]> = { upcoming: [], past: [], cancelled: [] };
  for (const ticket of tickets) groups[tabOf(ticket, now)].push(ticket);
  // Upcoming: soonest first. Past and cancelled: most recent first.
  groups.upcoming.sort((a, b) => startTime(a) - startTime(b));
  groups.past.sort((a, b) => startTime(b) - startTime(a));
  groups.cancelled.sort((a, b) => startTime(b) - startTime(a));
  return groups;
}

/** "Ticket 2 of 3" within the same order (booking). null when it stands alone. */
export function ticketPosition(
  ticket: Ticket,
  all: Ticket[]
): { index: number; total: number } | null {
  if (!ticket.bookingId) return null;
  const siblings = all
    .filter((t) => t.bookingId === ticket.bookingId)
    .sort((a, b) => a.ticketNumber.localeCompare(b.ticketNumber));
  if (siblings.length < 2) return null;
  return { index: siblings.findIndex((t) => t.id === ticket.id) + 1, total: siblings.length };
}

export const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; variant: BadgeVariant }
> = {
  VALID: { label: "Valid", variant: "success" },
  CHECKED_IN: { label: "Checked in", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
  REFUNDED: { label: "Refunded", variant: "info" },
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  CONFIRMED: { label: "Paid", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
  REFUNDED: { label: "Refunded", variant: "info" },
};

/** Only a VALID ticket gets a scannable QR or a PDF pass. */
export function canShowQr(ticket: Ticket): boolean {
  return (
    ticket.status === "VALID" &&
    Boolean(ticket.qrToken) &&
    !isRefundClosed(ticket.refundStatus)
  );
}

export const REFUND_STATUS_META: Record<
  RefundStatus,
  { label: string; variant: BadgeVariant; explanation: string }
> = {
  PENDING: {
    label: "Refund pending",
    variant: "warning",
    explanation: "Your refund request is with the organizer. Your tickets stay valid until it is approved.",
  },
  APPROVED: {
    label: "Refund approved",
    variant: "info",
    explanation: "The organizer approved your request. Your tickets are cancelled and the money is on its way.",
  },
  REJECTED: {
    label: "Refund rejected",
    variant: "danger",
    explanation: "The organizer did not approve this request. Your tickets are still valid.",
  },
  REFUNDED: {
    label: "Refunded",
    variant: "info",
    explanation: "The money has been returned to you. These tickets are cancelled.",
  },
};

/** Badge for the ticket's own state. A refund that was approved shows as such. */
export function ticketBadge(ticket: Ticket): { label: string; variant: BadgeVariant } {
  if (ticket.status !== "REFUNDED" && ticket.refundStatus === "APPROVED") {
    return REFUND_STATUS_META.APPROVED;
  }
  return TICKET_STATUS_META[ticket.status];
}

/** Joins the refund state of each booking (from order history) onto its tickets. */
export function withRefunds(tickets: Ticket[], orders: Order[] | undefined): Ticket[] {
  if (!orders || orders.length === 0) return tickets;
  const byId = new Map(orders.map((o) => [o.id, o]));
  return tickets.map((ticket) => {
    const order = ticket.bookingId ? byId.get(ticket.bookingId) : undefined;
    if (!order) return ticket;
    const refundStatus = order.refundStatus ?? ticket.refundStatus;
    const refunded = refundStatus === "REFUNDED" || order.status === "REFUNDED";
    return {
      ...ticket,
      refundStatus: refunded ? "REFUNDED" : refundStatus,
      status: refunded ? "REFUNDED" : ticket.status,
    };
  });
}

export function venueLabel(ticket: Ticket): string {
  if (ticket.event.isOnline) return "Online event";
  const parts = [ticket.event.venueName, ticket.event.city].filter(
    (p): p is string => Boolean(p)
  );
  return parts.length > 0 ? parts.join(", ") : "Venue to be announced";
}

export function sortOrders(orders: Order[]): Order[] {
  return [...orders].sort(
    (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
  );
}
