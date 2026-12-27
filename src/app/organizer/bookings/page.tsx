import { BookingsOverview } from "@/components/organizer/BookingsOverview";

export default function OrganizerBookingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
          Bookings
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Monitor live orders, ticket reservations, and confirmed revenue.
        </p>
      </div>

      <BookingsOverview />
    </div>
  );
}
