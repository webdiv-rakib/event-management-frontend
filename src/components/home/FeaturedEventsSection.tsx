"use client";

import { EventGridSection } from "@/components/home/EventGridSection";
import { useFeaturedEvents } from "@/hooks/usePublicEvents";

export function FeaturedEventsSection() {
  const { data, isLoading, isError, refetch } = useFeaturedEvents();

  return (
    <EventGridSection
      id="featured-events"
      title="Featured events"
      description="Hand-picked events our team is excited about."
      events={data}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => void refetch()}
      skeletonCount={4}
      emptyTitle="No featured events right now"
      emptyDescription="Check back soon, or browse everything that is on."
      cardEntrance="left-to-right"
    />
  );
}
