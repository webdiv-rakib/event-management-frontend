"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { CalendarClock, LinkIcon } from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { CheckoutShell } from "@/components/checkout/CheckoutShell";
import { PaymentStep } from "@/components/checkout/PaymentStep";
import { TicketsStep } from "@/components/checkout/TicketsStep";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { EmptyState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { isValidBookingId, isValidEventId, loginUrlFor } from "@/lib/checkout";
import { isBookingAvailable } from "@/lib/data-mode";

export function CheckoutClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!isBookingAvailable()) {
    return (
      <div className="mx-auto w-full max-w-[640px] px-4 py-16 sm:px-6">
        <h1 className="sr-only">Checkout</h1>
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" />}
          title="Booking opens soon"
          description="Ticket booking is not available yet. You can still browse events."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      </div>
    );
  }

  const query = searchParams.toString();
  // Keep the whole URL (selection included) so login can bring the user back here.
  const returnTo = query ? `${pathname}?${query}` : pathname;
  const eventId = searchParams.get("eventId");
  const bookingId = searchParams.get("bookingId");

  let content: React.ReactNode;
  if (isValidBookingId(bookingId)) {
    content = (
      <PaymentStep bookingId={bookingId} eventIdHint={isValidEventId(eventId) ? eventId : null} />
    );
  } else if (isValidEventId(eventId)) {
    content = <TicketsStep eventId={eventId} />;
  } else {
    content = (
      <CheckoutShell eventId={null} eventTitle={null} step={1}>
        <EmptyState
          icon={<LinkIcon className="h-5 w-5" />}
          title="This checkout link is not valid"
          description="Choose an event and select your tickets to start again."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      </CheckoutShell>
    );
  }

  return (
    <>
      <DemoLabel areas={["events", "booking"]} />
      <RoleGuard
      allowedRoles={["ATTENDEE", "USER", "ORGANIZER", "ADMIN", "SUPER_ADMIN"]}
      redirectTo={loginUrlFor(returnTo)}
    >
        {content}
      </RoleGuard>
    </>
  );
}
