import type { Metadata } from "next";
import { OrganizerCheckInClient } from "@/components/organizer/OrganizerCheckInClient";

export const metadata: Metadata = {
  title: "Live Check-in",
  description: "Real-time attendee check-in feed synced across gate scanners.",
};

export default async function OrganizerCheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  const { eventId } = await searchParams;
  return <OrganizerCheckInClient initialEventId={eventId} />;
}
