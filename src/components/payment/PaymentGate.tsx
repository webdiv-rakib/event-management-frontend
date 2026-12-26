"use client";

import { useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarClock, LinkIcon } from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { ResultFrame } from "@/components/payment/ResultFrame";
import { EmptyState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { isValidBookingId, loginUrlFor } from "@/lib/checkout";
import { isBookingAvailable } from "@/lib/data-mode";
import { readPendingPayment } from "@/lib/pending-payment";

const noSubscription = () => () => {};

interface PaymentGateProps {
  /** Receives the validated booking id and the raw `reason` value (fail page only). */
  children: (params: { bookingId: string; reason: string | null }) => React.ReactNode;
}

/**
 * Shared entry for both payment result pages: booking flag, URL check and
 * login. The URL is only a pointer to a booking; the server decides the result.
 */
export function PaymentGate({ children }: PaymentGateProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // undefined while rendering on the server, where the tab storage is unknown.
  const pendingBookingId = useSyncExternalStore(
    noSubscription,
    readPendingPayment,
    () => undefined
  );

  if (!isBookingAvailable()) {
    return (
      <ResultFrame>
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" />}
          title="Booking opens soon"
          description="Ticket booking is not available yet. You can still browse events."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      </ResultFrame>
    );
  }

  const bookingId = searchParams.get("bookingId") ?? pendingBookingId;
  if (bookingId === undefined) {
    return (
      <ResultFrame>
        <div
          className="h-48 animate-pulse rounded-[20px] bg-(--es-track)"
          role="status"
          aria-label="Loading"
        />
      </ResultFrame>
    );
  }
  if (!isValidBookingId(bookingId)) {
    return (
      <ResultFrame>
        <EmptyState
          icon={<LinkIcon className="h-5 w-5" />}
          title="This payment link is not valid"
          description="We could not tell which booking this is. You can find your bookings in My Tickets."
          actionLabel="Go to My Tickets"
          actionHref={ROUTES.MY_TICKETS}
        />
      </ResultFrame>
    );
  }

  const query = searchParams.toString();
  const returnTo = query ? `${pathname}?${query}` : pathname;
  return (
    <RoleGuard
      allowedRoles={["ATTENDEE", "USER", "ORGANIZER", "ADMIN", "SUPER_ADMIN"]}
      redirectTo={loginUrlFor(returnTo)}
    >
      {children({ bookingId, reason: searchParams.get("reason") })}
    </RoleGuard>
  );
}
