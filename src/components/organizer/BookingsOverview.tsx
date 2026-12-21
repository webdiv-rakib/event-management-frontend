"use client";

import { Download, Info, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { useOrganizerBookings } from "@/hooks/useOrganizer";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import type { BookingStatus } from "@/types/organizer";

function getBookingBadge(status: BookingStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", variant: "success" };
    case "PENDING":
      return { label: "Pending", variant: "warning" };
    case "REFUND_REQUESTED":
      return { label: "Refund requested", variant: "warning" };
    case "REFUNDED":
    case "CANCELLED":
    case "EXPIRED":
      return { label: status.replace("_", " "), variant: "danger" };
    default:
      return { label: status, variant: "neutral" };
  }
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

export function BookingsOverview({ eventId }: { eventId?: string }) {
  const { data, isLoading } = useOrganizerBookings(eventId);
  const bookings = data?.items ?? [];
  const endpointPending = data?.endpointPending ?? false;

  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.quantity, 0);
  const totalRevenue = confirmedBookings.reduce(
    (sum, b) => sum + Number(b.totalAmount || 0),
    0
  );

  const handleExportCsv = () => {
    if (bookings.length === 0) {
      toast.error("No bookings to export yet");
      return;
    }

    const headers = [
      "Booking #",
      "Event",
      "Attendee",
      "Email",
      "Tier",
      "Quantity",
      "Total (BDT)",
      "Status",
      "Date",
    ];
    const rows = bookings.map((b) => [
      b.bookingNumber,
      b.eventTitle,
      b.attendeeName,
      b.attendeeEmail,
      b.tierSummary,
      b.quantity,
      b.totalAmount,
      b.status,
      formatDate(b.createdAt),
    ]);
    downloadCsv("eventsphere-bookings.csv", headers, rows);
    toast.success(`Exported ${bookings.length} bookings to CSV`);
  };

  return (
    <div className="es-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F1F3] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-bold text-[#141826]">
                Recent bookings
              </h2>
              <Badge variant="success" pulseDot>
                Live
              </Badge>
            </div>
            <p className="text-xs text-[#5C6370]">
              Orders, reserved seats, and confirmed ticket revenue.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="es-btn es-btn-sm"
        >
          <Download className="h-3.5 w-3.5" />
          Export bookings CSV
        </button>
      </div>

      {/* Mini Summary Row */}
      <div className="grid gap-3 border-b border-[#F0F1F3] bg-[#FAFAFB] px-5 py-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium text-[#5C6370]">
            Total bookings
          </p>
          <p className="text-lg font-bold text-[#141826]">{bookings.length}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#5C6370]">
            Confirmed orders
          </p>
          <p className="text-lg font-bold text-[#0B6635]">
            {confirmedBookings.length}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#5C6370]">
            Tickets booked
          </p>
          <p className="text-lg font-bold text-[#141826]">{totalTickets}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#5C6370]">
            Confirmed revenue
          </p>
          <p className="text-lg font-bold text-[#141826]">
            {formatBDT(totalRevenue)}
          </p>
        </div>
      </div>

      {endpointPending && (
        <div className="mx-5 mt-4 flex items-start gap-2 rounded-[10px] border border-[#F3B4C4] bg-[#FDE7EC]/50 px-3.5 py-2.5 text-xs text-[#454B57]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D61F4E]" />
          <span>
            Waiting on backend bookings endpoint (
            <code className="font-mono">GET /organizer/bookings</code> — BE-10 /
            BE-18). Real-time orders will appear here automatically once merged.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-12 animate-pulse rounded-[10px] bg-[#F1F2F4]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="No bookings yet"
            description="Once attendees reserve or purchase tickets, their orders will show up here live."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E9EBEE] bg-[#FAFAFB] text-xs font-semibold text-[#5C6370]">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-4 py-3">Attendee</th>
                <th className="px-4 py-3">Event &amp; tier</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1F3]">
              {bookings.map((booking) => {
                const badge = getBookingBadge(booking.status);
                return (
                  <tr
                    key={booking.id}
                    className="transition hover:bg-[#FAFAFB]"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#141826]">
                      {booking.bookingNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#141826]">
                        {booking.attendeeName}
                      </p>
                      <p className="text-xs text-[#5C6370]">
                        {booking.attendeeEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#141826]">
                        {booking.eventTitle}
                      </p>
                      <p className="text-xs text-[#5C6370]">
                        {booking.tierSummary}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#454B57]">
                      {booking.quantity}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#141826]">
                      {formatBDT(booking.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-[#5C6370]">
                      {formatDate(booking.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
