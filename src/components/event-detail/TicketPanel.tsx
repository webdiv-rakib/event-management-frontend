"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatBdtPrice } from "@/lib/event-format";
import { formatSaleWindow } from "@/lib/event-detail-format";
import { cn } from "@/lib/format";
import {
  MAX_TICKETS_PER_ORDER,
  TIER_STATUS_LABEL,
  buildCheckoutHref,
  getTierMax,
  getTierStatus,
  summarizeOrder,
  type Selection,
  type TierStatus,
} from "@/lib/ticket-selection";
import type { NormalizedTicketType } from "@/types/public-event";

const LOW_STOCK = 20;
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

interface TicketPanelProps {
  eventId: string;
  tiers: NormalizedTicketType[];
  /** Already clamped to current stock and caps. */
  selection: Selection;
  onChange: (tierId: string, quantity: number) => void;
  now: number;
  eventClosed: boolean;
  zone: string;
}

function TierStockBadge({
  tier,
  status,
}: {
  tier: NormalizedTicketType;
  status: TierStatus;
}) {
  if (status !== "on-sale") {
    return <Badge variant="neutral">{TIER_STATUS_LABEL[status]}</Badge>;
  }
  if (tier.availableQuantity <= LOW_STOCK) {
    return <Badge variant="danger">Only {tier.availableQuantity} left</Badge>;
  }
  if (tier.totalQuantity > 0 && tier.soldQuantity / tier.totalQuantity >= 0.7) {
    return <Badge variant="warning">Selling fast</Badge>;
  }
  return <Badge variant="success">{tier.availableQuantity} left</Badge>;
}

export function TicketPanel(props: TicketPanelProps) {
  const { eventId, tiers, selection, onChange, now, eventClosed, zone } = props;

  const summary = useMemo(() => summarizeOrder(tiers, selection), [tiers, selection]);
  const orderFull = summary.count >= MAX_TICKETS_PER_ORDER;
  const href = buildCheckoutHref(eventId, summary.lines);
  const subtotalLabel = summary.subtotal > 0 ? formatBdtPrice(summary.subtotal) : summary.count > 0 ? "Free" : "৳0";

  return (
    <>
      <aside
        id="tickets"
        aria-labelledby="tickets-heading"
        className="es-card scroll-mt-24 p-5 shadow-[0_12px_32px_rgba(16,24,40,0.06)] sm:p-[22px] lg:flex lg:max-h-[calc(100vh-7rem)] lg:flex-col"
      >
        <h2 id="tickets-heading" className="shrink-0 text-[18px] font-bold">
          Select tickets
        </h2>

        {tiers.length === 0 ? (
          <p className="mt-3 text-sm text-(--es-muted)">
            Tickets for this event are not on sale yet.
          </p>
        ) : (
          <ul className="-mx-1 mt-2 flex flex-col gap-3 px-1 py-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {tiers.map((tier) => {
              const status = getTierStatus(tier, now, eventClosed);
              const disabled = status !== "on-sale";
              const quantity = selection[tier.id] ?? 0;
              const others = summary.count - quantity;
              const max = disabled ? 0 : getTierMax(tier, others);
              const min = tier.minPerBooking;
              const saleWindow = formatSaleWindow(tier.saleStartsAt, tier.saleEndsAt, zone);
              const nameId = `tier-${tier.id}-name`;
              const atLimit = quantity >= max;

              return (
                <li
                  key={tier.id}
                  className={cn(
                    "rounded-xl border p-3.5",
                    disabled
                      ? "border-(--es-border) bg-(--es-surface-subtle)"
                      : quantity > 0
                        ? "border-(--es-primary) bg-(--es-rose-soft)/40"
                        : "border-(--es-border) bg-(--es-surface)"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={cn("min-w-0", disabled && "opacity-70")}>
                      <p id={nameId} className="font-semibold">
                        {tier.name}
                      </p>
                      {tier.description && (
                        <p className="mt-0.5 text-[13px] text-(--es-muted)">
                          {tier.description}
                        </p>
                      )}
                    </div>
                    <p
                      className={cn(
                        "shrink-0 text-[16px] font-bold",
                        disabled && "opacity-70"
                      )}
                    >
                      {formatBdtPrice(tier.price)}
                    </p>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="flex min-w-0 flex-col items-start gap-1.5">
                      <TierStockBadge tier={tier} status={status} />
                      {saleWindow && (
                        <p className="text-xs text-(--es-muted)">{saleWindow}</p>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-labelledby={nameId}
                      className="flex items-center gap-2"
                    >
                      <button
                        type="button"
                        disabled={disabled || quantity <= 0}
                        onClick={() =>
                          onChange(tier.id, quantity - 1 < min ? 0 : quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${tier.name}`}
                        className={cn("es-icon-btn", FOCUS, "disabled:cursor-not-allowed disabled:opacity-40")}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <output
                        aria-live="polite"
                        aria-label={`${tier.name} quantity`}
                        className="min-w-6 text-center text-[15px] font-semibold tabular-nums"
                      >
                        {quantity}
                      </output>
                      <button
                        type="button"
                        disabled={disabled || max < min || atLimit}
                        onClick={() =>
                          onChange(tier.id, quantity === 0 ? Math.max(min, 1) : quantity + 1)
                        }
                        aria-label={`Increase quantity of ${tier.name}`}
                        className={cn("es-icon-btn", FOCUS, "disabled:cursor-not-allowed disabled:opacity-40")}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-3 text-xs text-(--es-muted)" aria-live="polite">
          {orderFull
            ? `You have reached the limit of ${MAX_TICKETS_PER_ORDER} tickets per order.`
            : `Up to ${MAX_TICKETS_PER_ORDER} tickets per order.`}
        </p>

        {/* Desktop summary; on mobile the fixed bar below is used instead. */}
        <div className="mt-4 hidden border-t border-(--es-border-divider) pt-4 lg:block">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-sm text-(--es-muted)">
              Subtotal ({summary.count} {summary.count === 1 ? "ticket" : "tickets"})
            </span>
            <span className="text-[18px] font-bold" aria-live="polite">
              {subtotalLabel}
            </span>
          </div>
          <CheckoutButton enabled={summary.count > 0} href={href} />
        </div>
      </aside>

      <div
        role="region"
        aria-label="Order summary"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-(--es-border) bg-(--es-surface) px-4 py-3 shadow-[0_-8px_24px_rgba(16,24,40,0.08)] lg:hidden"
      >
        <div className="min-w-0">
          <p className="text-xs text-(--es-muted)">
            {summary.count} {summary.count === 1 ? "ticket" : "tickets"}
          </p>
          <p className="text-[17px] font-bold" aria-live="polite">
            {subtotalLabel}
          </p>
        </div>
        <div className="ml-auto min-w-0 flex-1 sm:max-w-[260px]">
          <CheckoutButton enabled={summary.count > 0} href={href} />
        </div>
      </div>
    </>
  );
}

function CheckoutButton({ enabled, href }: { enabled: boolean; href: string }) {
  if (!enabled) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        className="es-btn es-btn-primary h-12 w-full"
      >
        Proceed to Checkout
      </button>
    );
  }
  return (
    <Link href={href} className={cn("es-btn es-btn-primary h-12 w-full", FOCUS)}>
      Proceed to Checkout
    </Link>
  );
}
