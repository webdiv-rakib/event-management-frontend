"use client";

import { EventGridSection } from "@/components/home/EventGridSection";
import { useUpcomingEvents } from "@/hooks/usePublicEvents";

export function UpcomingEventsSection() {
  const { data, isLoading, isError, refetch } = useUpcomingEvents();

  return (
    <EventGridSection
      id="upcoming-events"
      title="Upcoming events"
      description="Happening soonest first."
      events={data}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => void refetch()}
      skeletonCount={8}
      emptyTitle="No upcoming events yet"
      emptyDescription="New events are added every day. Check back soon."
      showViewAll
      cardEntrance="right-to-left"
    />
  );
}
