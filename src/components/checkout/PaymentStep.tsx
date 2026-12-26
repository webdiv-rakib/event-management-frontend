"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, SearchX } from "lucide-react";
import { CheckoutShell, StepFooter } from "@/components/checkout/CheckoutShell";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { PromoBox, type PromoStatus } from "@/components/checkout/PromoBox";
import { ReservationTimer } from "@/components/checkout/ReservationTimer";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  useApplyBookingPromo,
  useCancelBooking,
  useBooking,
  useInitiatePayment,
  useRemoveBookingPromo,
} from "@/hooks/useBooking";
import { useCountdown } from "@/hooks/useCountdown";
import { useEventDetail } from "@/hooks/usePublicEvents";
import { ApiError } from "@/lib/axios";
import { formatTaka, loginUrlFor } from "@/lib/checkout";
import { rememberPendingPayment } from "@/lib/pending-payment";
import { cn } from "@/lib/format";
import { canCancelBooking, canEditBookingPromo, describeBookingError } from "@/services/booking.service";
import type { BookingErrorInfo } from "@/types/booking";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

export function PaymentStep({
  bookingId,
  eventIdHint,
}: {
  bookingId: string;
  eventIdHint: string | null;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const booking = useBooking(bookingId);
  const data = booking.data;
  const eventId = data?.eventId ?? eventIdHint ?? "";
  const event = useEventDetail(eventId);
  const eventTitle = event.data?.available ? event.data.event.title : null;

  const countdown = useCountdown(data?.status === "PENDING" ? data.expiresAt : null);
  const statusDead = data?.status === "EXPIRED" || data?.status === "CANCELLED";
  const expired = statusDead || countdown.expired;

  // When the clock says time is up, sync the real status from the server once.
  const refetchBooking = booking.refetch;
  useEffect(() => {
    if (countdown.expired) void refetchBooking();
  }, [countdown.expired, refetchBooking]);

  const applyPromo = useApplyBookingPromo(bookingId);
  const removePromo = useRemoveBookingPromo(bookingId);
  const pay = useInitiatePayment();
  const cancel = useCancelBooking(bookingId);
  const payLock = useRef(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<BookingErrorInfo | null>(null);

  // Coming back from the gateway with the browser's back button.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        payLock.current = false;
        setRedirecting(false);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const frame = (node: React.ReactNode) => (
    <CheckoutShell eventId={null} eventTitle={null} step={2}>{node}</CheckoutShell>
  );

  if (booking.isPending) {
    return frame(
      <div className="h-64 animate-pulse rounded-[14px] bg-(--es-track)" role="status" aria-label="Loading your booking" />
    );
  }
  if (booking.isError || !data) {
    const info = describeBookingError(booking.error);
    if (info.kind === "unauthorized") {
      return frame(
        <EmptyState
          title="Please sign in again"
          description={info.message}
          actionLabel="Sign in"
          actionHref={loginUrlFor(`${ROUTES.CHECKOUT}?bookingId=${bookingId}`)}
        />
      );
    }
    if (info.kind === "not-found" || (booking.error instanceof ApiError && booking.error.statusCode === 403)) {
      return frame(
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="Booking not found"
          description="We could not find this booking. It may belong to another account."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      );
    }
    return frame(<ErrorState title="Could not load your booking" message={info.message} onRetry={() => void booking.refetch()} />);
  }

  const backHref = ROUTES.EVENT_DETAIL(data.eventId);
  const promoStatus: PromoStatus = applyPromo.isPending || removePromo.isPending
    ? "checking"
    : data.promoCode
      ? "applied"
      : applyPromo.isError
        ? "error"
        : "idle";
  const promoMessage = applyPromo.isError
    ? describeBookingError(applyPromo.error).message
    : removePromo.isError
      ? describeBookingError(removePromo.error).message
      : null;

  const handlePay = () => {
    if (payLock.current || expired || data.status !== "PENDING") return;
    payLock.current = true;
    setError(null);
    pay.mutate(bookingId, {
      onSuccess: (url) => {
        setRedirecting(true);
        rememberPendingPayment(bookingId);
        window.location.assign(url);
      },
      onError: (err) => {
        payLock.current = false;
        const info = describeBookingError(err);
        setError(info);
        if (info.kind === "expired" || info.kind === "sold-out") void booking.refetch();
      },
    });
  };

  const handleCancel = () => {
    setError(null);
    cancel.mutate(undefined, {
      onSuccess: () => router.replace(backHref),
      onError: (err) => setError(describeBookingError(err)),
    });
  };

  const confirmed = data.status === "CONFIRMED";
  const refunded = data.status === "REFUNDED";
  const canPay = data.status === "PENDING" && !expired && !redirecting && !pay.isPending && !cancel.isPending;

  return (
    <CheckoutShell eventId={data.eventId} eventTitle={eventTitle} step={2}>
      <div className="flex flex-wrap items-start gap-7">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <h2 className="text-xl font-bold">Review and pay</h2>
              <p className="mt-1 text-(--es-muted)">
                {data.status === "PENDING" && !expired
                  ? "Your tickets are reserved while you complete payment."
                  : "Check your order below."}
              </p>
            </div>
            <div className="ml-auto">
              {data.status === "PENDING" && countdown.hasTimer && countdown.remainingMs !== null && countdown.milestone && (
                <ReservationTimer remainingMs={countdown.remainingMs} milestone={countdown.milestone} />
              )}
            </div>
          </div>

          {expired && data.status !== "CONFIRMED" && data.status !== "REFUNDED" && (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-(--es-rose-border) bg-(--es-danger-bg) p-4 text-(--es-danger-text) sm:flex-row sm:items-center">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold">Your reservation has expired</p>
                <p className="mt-0.5 text-sm">
                  The tickets have been released and payment is no longer possible for this booking.
                </p>
              </div>
              <Link href={backHref} className={cn("es-btn es-btn-primary", FOCUS)}>
                Select tickets again
              </Link>
            </div>
          )}

          {confirmed && (
            <div role="status" className="flex items-start gap-3 rounded-xl bg-(--es-success-bg) p-4 text-(--es-success-text)">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">This booking is already paid</p>
                <Link href={ROUTES.MY_TICKETS} className="mt-1 inline-block text-sm font-semibold underline">
                  View my tickets
                </Link>
              </div>
            </div>
          )}
          {refunded && (
            <p role="status" className="rounded-xl bg-(--es-pill-bg) p-4 text-sm">This booking has been refunded.</p>
          )}

          <section aria-labelledby="contact-heading" className="es-card p-5">
            <h3 id="contact-heading" className="text-base font-bold">Contact details</h3>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-(--es-muted)">Name</dt>
                <dd className="mt-0.5 font-semibold break-words">{user?.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-(--es-muted)">Email</dt>
                <dd className="mt-0.5 font-semibold break-all">{user?.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-(--es-muted)">Phone</dt>
                <dd className="mt-0.5 font-semibold">{user?.phone || "Not provided"}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-(--es-muted)">Your tickets are sent to this email. These details come from your account.</p>
          </section>

          <p className="es-card-subtle flex items-center gap-2.5 px-4 py-3.5 text-[13px] text-(--es-muted)">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            When you click Pay now, you are taken to our secure payment page to finish paying.
          </p>

          {error && (
            <div role="alert" className="rounded-xl bg-(--es-danger-bg) p-3.5 text-sm text-(--es-danger-text)">
              <p>{error.message}</p>
              {error.kind === "unauthorized" && (
                <Link href={loginUrlFor(`${ROUTES.CHECKOUT}?eventId=${data.eventId}&bookingId=${bookingId}`)} className="mt-1.5 inline-block font-semibold underline">
                  Sign in
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_320px]">
          <OrderSummary
            lines={data.items.map((i) => ({
              key: i.ticketTypeId,
              label: `${i.quantity} × ${i.ticketTypeName}`,
              amount: i.lineTotal,
            }))}
            promo={
              canEditBookingPromo() ? (
                <PromoBox
                  idPrefix="payment"
                  status={promoStatus}
                  appliedCode={data.promoCode}
                  message={promoStatus === "applied" ? `${data.promoCode} applied` : promoMessage}
                  disabled={!canPay}
                  onApply={(code) => applyPromo.mutate({ code, eventId: data.eventId })}
                  onRemove={() => removePromo.mutate()}
                />
              ) : data.promoCode ? (
                <p className="text-sm font-medium text-(--es-success-text)">
                  {data.promoCode} applied
                </p>
              ) : null
            }
            subtotal={data.subtotal}
            discount={data.discountAmount}
            serviceFee={data.serviceFee}
            total={data.totalAmount}
          />
        </div>
      </div>

      <StepFooter
        step={2}
        totalLabel={formatTaka(data.totalAmount)}
        detail={`${data.items.reduce((n, i) => n + i.quantity, 0)} tickets`}
      >
        <Link href={backHref} className={cn("es-btn", FOCUS)}>
          Back to event
        </Link>
        {canCancelBooking() && data.status === "PENDING" && !expired && (
          <button type="button" onClick={handleCancel} disabled={!canPay} className={cn("es-btn", FOCUS)}>
            {cancel.isPending ? "Cancelling…" : "Cancel booking"}
          </button>
        )}
        <button type="button" onClick={handlePay} disabled={!canPay} className="es-btn es-btn-primary min-w-[140px]">
          {redirecting || pay.isPending ? "Redirecting…" : "Pay now"}
        </button>
      </StepFooter>
    </CheckoutShell>
  );
}
