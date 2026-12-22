"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Clock, Loader2, RefreshCw, TicketX } from "lucide-react";
import { BookingSummaryCard } from "@/components/payment/BookingSummaryCard";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { PaymentGate } from "@/components/payment/PaymentGate";
import { ResultFrame, ResultHeader } from "@/components/payment/ResultFrame";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { MAX_PAYMENT_CHECKS, usePaymentBooking } from "@/hooks/usePaymentBooking";
import { useEventDetail } from "@/hooks/usePublicEvents";
import { loginUrlFor } from "@/lib/checkout";
import { describeBookingError } from "@/services/booking.service";

function SuccessContent({ bookingId }: { bookingId: string }) {
  const [baseline, setBaseline] = useState(0);
  const { query: booking, total, checks } = usePaymentBooking(bookingId, baseline);
  const { data, isPending, isError, error, refetch, isFetching } = booking;

  const event = useEventDetail(data?.eventId ?? "");
  const eventTitle = event.data?.available ? event.data.event.title : null;

  if (isPending) {
    return (
      <ResultFrame>
        <div role="status" className="flex flex-col items-center gap-3 py-16 text-(--es-muted)">
          <Loader2 className="h-8 w-8 animate-spin text-(--es-primary)" aria-hidden="true" />
          <p className="text-sm font-medium">Checking your payment…</p>
        </div>
      </ResultFrame>
    );
  }

  if (isError || !data) {
    const info = describeBookingError(error);
    if (info.kind === "not-found") {
      return (
        <ResultFrame>
          <h1 className="sr-only">Booking not found</h1>
          <EmptyState
            icon={<TicketX className="h-5 w-5" />}
            title="We could not find this booking"
            description="It may belong to another account. Your own bookings are in My Tickets."
            actionLabel="Go to My Tickets"
            actionHref={ROUTES.MY_TICKETS}
          />
        </ResultFrame>
      );
    }
    if (info.kind === "unauthorized") {
      return (
        <ResultFrame>
          <h1 className="sr-only">Sign in required</h1>
          <EmptyState
            title="Please sign in again"
            description={info.message}
            actionLabel="Sign in"
            actionHref={loginUrlFor(`${ROUTES.MY_TICKETS}`)}
          />
        </ResultFrame>
      );
    }
    return (
      <ResultFrame>
        <h1 className="sr-only">Payment status</h1>
        <ErrorState
          title="Could not check your payment"
          message={info.message}
          onRetry={() => void refetch()}
        />
      </ResultFrame>
    );
  }

  const eventUrl = ROUTES.EVENT_DETAIL(data.eventId);

  if (data.status === "CONFIRMED") {
    return (
      <ResultFrame>
        <div className="flex flex-col gap-6">
          <ResultHeader
            tone="success"
            icon={<CheckCircle2 className="h-7 w-7" aria-hidden="true" />}
            title="Payment successful"
            message="Your booking is confirmed. Your tickets and QR codes are ready in My Tickets."
          />
          <BookingSummaryCard booking={data} eventTitle={eventTitle} />
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={ROUTES.MY_TICKETS} className="es-btn es-btn-primary">
              View my tickets
            </Link>
            <Link href={ROUTES.EVENTS} className="es-btn">
              Browse more events
            </Link>
          </div>
        </div>
      </ResultFrame>
    );
  }

  if (data.status === "PENDING") {
    const gaveUp = checks >= MAX_PAYMENT_CHECKS;
    return (
      <ResultFrame>
        <div className="flex flex-col gap-6">
          <ResultHeader
            tone="warning"
            icon={
              gaveUp ? (
                <Clock className="h-7 w-7" aria-hidden="true" />
              ) : (
                <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              )
            }
            title={gaveUp ? "Still waiting for confirmation" : "Confirming your payment"}
            message={
              gaveUp
                ? "Your bank or payment provider is taking longer than usual. Do not pay again. Refresh to check once more, or look in My Tickets in a few minutes."
                : "Please keep this page open. We are waiting for your payment provider to confirm."
            }
          />
          {gaveUp && (
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                className="es-btn es-btn-primary"
                disabled={isFetching}
                onClick={() => {
                  setBaseline(total);
                  void refetch();
                }}
              >
                <RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" />
                Check again
              </button>
              <Link href={ROUTES.MY_TICKETS} className="es-btn">
                Go to My Tickets
              </Link>
            </div>
          )}
        </div>
      </ResultFrame>
    );
  }

  // EXPIRED, CANCELLED or REFUNDED: never show success.
  const copy =
    data.status === "EXPIRED"
      ? {
          title: "This reservation expired",
          message: "The time to pay ran out and the tickets were released. Select your tickets again to start over.",
        }
      : data.status === "REFUNDED"
        ? {
            title: "This booking was refunded",
            message: "The payment for this booking has been refunded, so it has no active tickets.",
          }
        : {
            title: "This booking was cancelled",
            message: "This booking is cancelled, so it has no active tickets.",
          };
  return (
    <ResultFrame>
      <div className="flex flex-col gap-6">
        <ResultHeader
          tone="danger"
          icon={<TicketX className="h-7 w-7" aria-hidden="true" />}
          title={copy.title}
          message={copy.message}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={eventUrl} className="es-btn es-btn-primary">
            Select tickets again
          </Link>
          <Link href={ROUTES.MY_TICKETS} className="es-btn">
            Go to My Tickets
          </Link>
        </div>
      </div>
    </ResultFrame>
  );
}

export function PaymentSuccess() {
  return (
    <>
      <DemoLabel areas={["booking"]} />
      <PaymentGate>{({ bookingId }) => <SuccessContent bookingId={bookingId} />}</PaymentGate>
    </>
  );
}
