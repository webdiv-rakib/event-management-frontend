"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Info, Minus, Plus, SearchX } from "lucide-react";
import { CheckoutShell, StepFooter } from "@/components/checkout/CheckoutShell";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { PromoBox, type PromoStatus } from "@/components/checkout/PromoBox";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useCreateBooking, usePromoPreview } from "@/hooks/useBooking";
import { useNow } from "@/hooks/useNow";
import { useEventDetail } from "@/hooks/usePublicEvents";
import { ApiError } from "@/lib/axios";
import {
  bookingUrl,
  formatTaka,
  isEventClosed,
  loginUrlFor,
  newIdempotencyKey,
  parseTicketsParam,
  reconcileRequest,
  ticketsStepUrl,
} from "@/lib/checkout";
import { formatSaleWindow, getEventZone } from "@/lib/event-detail-format";
import { formatBdtPrice } from "@/lib/event-format";
import { cn } from "@/lib/format";
import {
  MAX_TICKETS_PER_ORDER,
  TIER_STATUS_LABEL,
  getTierMax,
  getTierStatus,
  sanitizeSelection,
  summarizeOrder,
  type Selection,
} from "@/lib/ticket-selection";
import { describeBookingError } from "@/services/booking.service";
import type { BookingErrorInfo } from "@/types/booking";
import type { NormalizedEvent } from "@/types/public-event";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";
const LOW_STOCK = 20;

function Loaded({
  event,
  eventRefetch,
}: {
  event: NormalizedEvent;
  eventRefetch: () => Promise<unknown>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const now = useNow();
  const zone = getEventZone(event);
  const closed = isEventClosed(event, now);
  const tiers = event.ticketTypes;

  // The URL is only a request: it is re-validated against the freshly loaded event.
  const [raw, setRaw] = useState<Selection>(() =>
    parseTicketsParam(searchParams.get("tickets"))
  );
  const [notices, setNotices] = useState<string[]>(
    () =>
      reconcileRequest(tiers, parseTicketsParam(searchParams.get("tickets")), Date.now(), isEventClosed(event, Date.now())).notices
  );
  const selection = useMemo(
    () => sanitizeSelection(tiers, raw, now, closed),
    [tiers, raw, now, closed]
  );
  const summary = useMemo(() => summarizeOrder(tiers, selection), [tiers, selection]);
  const items = useMemo(
    () => summary.lines.map((l) => ({ ticketTypeId: l.tier.id, quantity: l.quantity })),
    [summary.lines]
  );

  const [promoCode, setPromoCode] = useState<string | null>(null);
  const preview = usePromoPreview({ code: promoCode, eventId: event.id, items });
  const promoStatus: PromoStatus = !promoCode
    ? "idle"
    : preview.isError
      ? "error"
      : preview.data
        ? "applied"
        : "checking";
  const promoApplied = promoStatus === "applied" && preview.data;
  const discount = promoApplied ? Math.min(preview.data?.discountAmount ?? 0, summary.subtotal) : 0;
  const total = Math.max(summary.subtotal - discount, 0);
  const promoBusy = promoStatus === "checking" || (preview.isFetching && Boolean(promoCode));

  const create = useCreateBooking();
  const lockRef = useRef(false);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);
  const [error, setError] = useState<BookingErrorInfo | null>(null);

  const handleChange = (tierId: string, quantity: number) => {
    const next = sanitizeSelection(tiers, { ...selection, [tierId]: quantity }, now, closed);
    setRaw(next);
    setNotices([]);
    router.replace(ticketsStepUrl(event.id, next), { scroll: false });
  };

  const handleContinue = () => {
    // Guard against double clicks: only one reservation request at a time.
    if (lockRef.current || summary.count === 0 || promoBusy) return;
    lockRef.current = true;
    setError(null);
    const code = promoApplied ? (promoCode ?? undefined) : undefined;
    const sig = JSON.stringify([event.id, items, code]);
    if (keyRef.current?.sig !== sig) keyRef.current = { sig, key: newIdempotencyKey() };
    create.mutate(
      { eventId: event.id, items, promoCode: code, idempotencyKey: keyRef.current.key },
      {
        onSuccess: (booking) => router.replace(bookingUrl(event.id, booking.id), { scroll: false }),
        onError: (err) => {
          lockRef.current = false;
          const info = describeBookingError(err);
          setError(info);
          // Stock changed while choosing: reload it so the steppers reflect reality.
          if (info.kind === "sold-out") void eventRefetch();
        },
      }
    );
  };

  const reserving = create.isPending;
  const currentUrl = ticketsStepUrl(event.id, selection);

  return (
    <CheckoutShell eventId={event.id} eventTitle={event.title} step={1}>
      <div className="flex flex-wrap items-start gap-7">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5">
          <div>
            <h2 className="text-xl font-bold">Choose tickets</h2>
            <p className="mt-1 text-(--es-muted)">
              Up to {MAX_TICKETS_PER_ORDER} tickets per order. Your tickets are reserved when you continue.
            </p>
          </div>

          {notices.length > 0 && (
            <div role="status" className="rounded-xl border border-(--es-warning-text)/30 bg-(--es-warning-bg) p-3.5 text-sm text-(--es-warning-text)">
              <p className="font-semibold">We updated your selection</p>
              <ul className="mt-1 list-disc pl-5">
                {Array.from(new Set(notices)).map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}

          {closed && (
            <p role="status" className="rounded-xl bg-(--es-danger-bg) p-3.5 text-sm text-(--es-danger-text)">
              Ticket sales for this event are closed.
            </p>
          )}

          <ul className="flex flex-col gap-3.5">
            {tiers.map((tier) => {
              const status = getTierStatus(tier, now, closed);
              const disabled = status !== "on-sale";
              const qty = selection[tier.id] ?? 0;
              const max = disabled ? 0 : getTierMax(tier, summary.count - qty);
              const min = tier.minPerBooking;
              const window = formatSaleWindow(tier.saleStartsAt, tier.saleEndsAt, zone);
              const nameId = `co-tier-${tier.id}`;
              return (
                <li
                  key={tier.id}
                  className={cn(
                    "es-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4",
                    disabled && "bg-(--es-surface-subtle)"
                  )}
                >
                  <div className={cn("min-w-[200px] flex-[1_1_240px]", disabled && "opacity-70")}>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <b id={nameId} className="text-base">{tier.name}</b>
                      {status !== "on-sale" ? (
                        <Badge variant="neutral">{TIER_STATUS_LABEL[status]}</Badge>
                      ) : tier.availableQuantity <= LOW_STOCK ? (
                        <Badge variant="danger">Only {tier.availableQuantity} left</Badge>
                      ) : (
                        <Badge variant="success">{tier.availableQuantity} left</Badge>
                      )}
                    </div>
                    {tier.description && (
                      <p className="mt-1.5 text-[13px] text-(--es-muted)">{tier.description}</p>
                    )}
                    {window && <p className="mt-1 text-xs text-(--es-muted)">{window}</p>}
                  </div>
                  <p className="text-[13px] text-(--es-muted)">
                    Price <b className="text-base text-(--es-ink)">{formatBdtPrice(tier.price)}</b>
                  </p>
                  <div role="group" aria-labelledby={nameId} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={disabled || qty <= 0 || reserving}
                      onClick={() => handleChange(tier.id, qty - 1 < min ? 0 : qty - 1)}
                      aria-label={`Fewer ${tier.name} tickets`}
                      className={cn("es-icon-btn disabled:cursor-not-allowed disabled:opacity-40", FOCUS)}
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <output aria-live="polite" aria-label={`${tier.name} quantity`} className="w-6 text-center text-base font-bold tabular-nums">
                      {qty}
                    </output>
                    <button
                      type="button"
                      disabled={disabled || max < min || qty >= max || reserving}
                      onClick={() => handleChange(tier.id, qty === 0 ? Math.max(min, 1) : qty + 1)}
                      aria-label={`More ${tier.name} tickets`}
                      className={cn("es-icon-btn disabled:cursor-not-allowed disabled:opacity-40", FOCUS)}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="es-card-subtle flex items-center gap-2.5 px-4 py-3.5 text-[13px] text-(--es-muted)">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            Tickets are locked for you once you continue. If the timer runs out, they go back on sale.
          </p>

          {error && (
            <div role="alert" className="rounded-xl bg-(--es-danger-bg) p-3.5 text-sm text-(--es-danger-text)">
              <p>{error.message}</p>
              {error.kind === "unauthorized" && (
                <Link href={loginUrlFor(currentUrl)} className="mt-1.5 inline-block font-semibold underline">
                  Sign in
                </Link>
              )}
              {error.kind === "pending-booking" && error.bookingId && (
                <Link href={bookingUrl(event.id, error.bookingId)} className="mt-1.5 inline-block font-semibold underline">
                  Open that booking
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_320px]">
          <OrderSummary
            lines={summary.lines.map((l) => ({
              key: l.tier.id,
              label: `${l.quantity} × ${l.tier.name}`,
              amount: l.tier.price * l.quantity,
            }))}
            promo={
              <PromoBox
                idPrefix="tickets"
                status={promoStatus}
                appliedCode={promoCode}
                message={
                  promoStatus === "error"
                    ? describeBookingError(preview.error).message
                    : promoApplied
                      ? `${promoCode} applied`
                      : null
                }
                disabled={reserving || summary.count === 0}
                onApply={setPromoCode}
                onRemove={() => setPromoCode(null)}
              />
            }
            subtotal={summary.subtotal}
            discount={discount}
            serviceFee={null}
            total={total}
            note="The final amount is confirmed by our server when your tickets are reserved."
          />
        </div>
      </div>

      <StepFooter
        step={1}
        totalLabel={formatTaka(total)}
        detail={`${summary.count} ${summary.count === 1 ? "ticket" : "tickets"}`}
      >
        <Link href={ROUTES.EVENT_DETAIL(event.id)} className={cn("es-btn", FOCUS)}>
          Back
        </Link>
        <button
          type="button"
          onClick={handleContinue}
          disabled={summary.count === 0 || reserving || promoBusy || closed}
          className="es-btn es-btn-primary min-w-[140px]"
        >
          {reserving ? "Reserving…" : "Continue"}
        </button>
      </StepFooter>
    </CheckoutShell>
  );
}

export function TicketsStep({ eventId }: { eventId: string }) {
  const { data, isPending, isError, error, refetch } = useEventDetail(eventId);

  const frame = (node: React.ReactNode) => (
    <CheckoutShell eventId={null} eventTitle={null} step={1}>{node}</CheckoutShell>
  );

  if (isPending) {
    return frame(
      <div className="h-64 animate-pulse rounded-[14px] bg-(--es-track)" role="status" aria-label="Loading checkout" />
    );
  }
  if (isError) {
    if (error instanceof ApiError && error.statusCode === 404) {
      return frame(
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="Event not found"
          description="This event may have been removed, or the checkout link is incorrect."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      );
    }
    return frame(<ErrorState title="Could not load this event" onRetry={() => void refetch()} />);
  }
  if (!data.available) {
    return frame(
      <EmptyState
        title="Event details are not available yet"
        description="We could not load this event. Please try again later."
        actionLabel="Browse all events"
        actionHref={ROUTES.EVENTS}
      />
    );
  }
  return <Loaded key={data.event.id} event={data.event} eventRefetch={refetch} />;
}
