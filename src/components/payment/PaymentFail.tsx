"use client";

import Link from "next/link";
import { Ban, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { PaymentGate } from "@/components/payment/PaymentGate";
import { ResultFrame, ResultHeader } from "@/components/payment/ResultFrame";
import { ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useBooking } from "@/hooks/useBooking";
import { useNow } from "@/hooks/useNow";
import { bookingUrl } from "@/lib/checkout";
import { describeFailure } from "@/lib/payment-result";
import { describeBookingError } from "@/services/booking.service";

function FailContent({ bookingId, reason }: { bookingId: string; reason: string | null }) {
  const booking = useBooking(bookingId);
  const now = useNow(15000);
  // Our own text only: `reason` is just a lookup key.
  const failure = describeFailure(reason);
  const { data, isPending, isError, error, refetch } = booking;

  if (isPending) {
    return (
      <ResultFrame>
        <div role="status" className="flex flex-col items-center gap-3 py-16 text-(--es-muted)">
          <Loader2 className="h-8 w-8 animate-spin text-(--es-primary)" aria-hidden="true" />
          <p className="text-sm font-medium">Checking your booking…</p>
        </div>
      </ResultFrame>
    );
  }

  const header = (
    <ResultHeader
      tone={failure.kind === "cancelled" ? "warning" : "danger"}
      icon={
        failure.kind === "cancelled" ? (
          <Ban className="h-7 w-7" aria-hidden="true" />
        ) : (
          <XCircle className="h-7 w-7" aria-hidden="true" />
        )
      }
      title={failure.title}
      message={failure.message}
    />
  );

  // Booking unreadable: still say what happened, but only offer safe next steps.
  if (isError || !data) {
    const info = describeBookingError(error);
    return (
      <ResultFrame>
        <div className="flex flex-col gap-6">
          {header}
          {info.kind !== "not-found" && (
            <ErrorState
              title="Could not check this booking"
              message={info.message}
              onRetry={() => void refetch()}
            />
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={ROUTES.EVENTS} className="es-btn es-btn-primary">
              Browse events
            </Link>
            <Link href={ROUTES.MY_TICKETS} className="es-btn">
              Go to My Tickets
            </Link>
          </div>
        </div>
      </ResultFrame>
    );
  }

  // The server is the source of truth: a paid booking is never shown as failed.
  if (data.status === "CONFIRMED") {
    return (
      <ResultFrame>
        <div className="flex flex-col gap-6">
          <ResultHeader
            tone="success"
            icon={<CheckCircle2 className="h-7 w-7" aria-hidden="true" />}
            title="This booking is already paid"
            message="Your payment went through, so there is nothing to retry. Your tickets are in My Tickets."
          />
          <div className="flex justify-center">
            <Link href={ROUTES.MY_TICKETS} className="es-btn es-btn-primary">
              View my tickets
            </Link>
          </div>
        </div>
      </ResultFrame>
    );
  }

  const expiresAt = data.expiresAt ? new Date(data.expiresAt).getTime() : null;
  const canRetry =
    data.status === "PENDING" && (expiresAt === null || Number.isNaN(expiresAt) || expiresAt > now);

  return (
    <ResultFrame>
      <div className="flex flex-col gap-6">
        {header}
        {canRetry ? (
          <>
            <p className="text-center text-sm text-(--es-muted)">
              Your tickets are still reserved. Try again before the timer on the payment page runs out.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href={bookingUrl(data.eventId, data.id)} className="es-btn es-btn-primary">
                Try again
              </Link>
              <Link href={ROUTES.EVENT_DETAIL(data.eventId)} className="es-btn">
                Back to event
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-center text-sm text-(--es-muted)">
              This reservation is no longer active, so the tickets were released. Select your tickets again to start over.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href={ROUTES.EVENT_DETAIL(data.eventId)} className="es-btn es-btn-primary">
                Select tickets again
              </Link>
              <Link href={ROUTES.EVENTS} className="es-btn">
                Browse events
              </Link>
            </div>
          </>
        )}
      </div>
    </ResultFrame>
  );
}

export function PaymentFail() {
  return (
    <>
      <DemoLabel areas={["booking"]} />
      <PaymentGate>
        {({ bookingId, reason }) => <FailContent bookingId={bookingId} reason={reason} />}
      </PaymentGate>
    </>
  );
}
