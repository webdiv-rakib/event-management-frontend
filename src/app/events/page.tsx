import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsPageClient } from "@/components/events/EventsPageClient";
import { EventsPageSkeleton } from "@/components/events/EventsPageSkeleton";

export const metadata: Metadata = {
  title: "All events",
  description: "Search and filter upcoming events across Bangladesh.",
};

export default function EventsPage() {
  return (
    <Suspense fallback={<EventsPageSkeleton />}>
      <EventsPageClient />
    </Suspense>
  );
}
