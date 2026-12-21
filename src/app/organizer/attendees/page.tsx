"use client";

import { AttendeeTable } from "@/components/organizer/AttendeeTable";
import { useMyEvents } from "@/hooks/useOrganizer";

export default function OrganizerAttendeesPage() {
  const { data } = useMyEvents({ page: 1, limit: 50 });
  const events = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#141826]">
          Attendees &amp; CSV export
        </h1>
        <p className="mt-1 text-sm text-[#5C6370]">
          Search, filter by check-in status, and download attendee reports as
          CSV.
        </p>
      </div>

      <AttendeeTable events={events} />
    </div>
  );
}
