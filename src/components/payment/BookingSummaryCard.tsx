import { OrderSummary } from "@/components/checkout/OrderSummary";
import type { Booking } from "@/types/booking";

/** Read-only order summary built from the server's booking (no promo box). */
export function BookingSummaryCard({
  booking,
  eventTitle,
}: {
  booking: Booking;
  eventTitle: string | null;
}) {
  return (
    <div className="flex flex-col gap-3">
      <dl className="es-card flex flex-wrap justify-between gap-x-6 gap-y-2 p-5 text-sm">
        <div>
          <dt className="text-(--es-muted)">Event</dt>
          <dd className="font-semibold">{eventTitle ?? "Your event"}</dd>
        </div>
        {booking.bookingNumber && (
          <div>
            <dt className="text-(--es-muted)">Order</dt>
            <dd className="font-semibold">#{booking.bookingNumber}</dd>
          </div>
        )}
      </dl>
      <OrderSummary
        lines={booking.items.map((item) => ({
          key: item.ticketTypeId,
          label: `${item.ticketTypeName} × ${item.quantity}`,
          amount: item.lineTotal,
        }))}
        promo={
          booking.promoCode ? (
            <p className="text-sm text-(--es-muted)">
              Promo code <b className="text-(--es-ink)">{booking.promoCode}</b> applied
            </p>
          ) : null
        }
        subtotal={booking.subtotal}
        discount={booking.discountAmount}
        serviceFee={booking.serviceFee}
        total={booking.totalAmount}
      />
    </div>
  );
}
