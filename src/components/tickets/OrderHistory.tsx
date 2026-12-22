"use client";

import { Badge } from "@/components/ui/Badge";
import { ErrorState } from "@/components/ui/StateViews";
import { useMyOrders } from "@/hooks/useTickets";
import { formatTaka } from "@/lib/checkout";
import { EVENT_TIME_ZONE } from "@/lib/event-format";
import { ORDER_STATUS_META, REFUND_STATUS_META, sortOrders } from "@/lib/tickets";

function shortDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: EVENT_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function OrderHistory() {
  const { data, isPending, isError, refetch } = useMyOrders();

  return (
    <section aria-labelledby="order-history-heading" className="mt-8">
      <h2 id="order-history-heading" className="mb-3 text-lg font-bold">
        Order history
      </h2>
      {isPending ? (
        <div className="h-32 animate-pulse rounded-[20px] bg-(--es-track)" role="status" aria-label="Loading orders" />
      ) : isError ? (
        <ErrorState
          title="Could not load your orders"
          message="Your tickets above are not affected. Try again in a moment."
          onRetry={() => void refetch()}
        />
      ) : data.length === 0 ? (
        <p className="es-card p-5 text-sm text-(--es-muted)">You have no orders yet.</p>
      ) : (
        // Scrolls inside its own box, so the page never scrolls sideways.
        <div
          className="es-card overflow-x-auto"
          role="region"
          aria-label="Order history table, scrolls sideways on small screens"
          tabIndex={0}
        >
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-(--es-border-table) text-xs font-semibold tracking-wide text-(--es-muted) uppercase">
                <th scope="col" className="px-4 py-3">Order</th>
                <th scope="col" className="px-4 py-3">Event</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Qty</th>
                <th scope="col" className="px-4 py-3">Amount</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Refund</th>
              </tr>
            </thead>
            <tbody>
              {sortOrders(data).map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <tr key={order.id} className="border-b border-(--es-border-divider) last:border-b-0">
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">#{order.orderNumber}</td>
                    <td className="px-4 py-3">{order.eventTitle}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-(--es-muted)">{shortDate(order.createdAt)}</td>
                    <td className="px-4 py-3">{order.quantity}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{formatTaka(order.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                    <td className="max-w-[260px] px-4 py-3 align-top">
                      {order.refundStatus ? (
                        <>
                          <Badge variant={REFUND_STATUS_META[order.refundStatus].variant}>
                            {REFUND_STATUS_META[order.refundStatus].label}
                          </Badge>
                          <p className="mt-1 text-xs text-(--es-muted)">
                            {REFUND_STATUS_META[order.refundStatus].explanation}
                          </p>
                        </>
                      ) : (
                        <span className="text-(--es-muted)">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
