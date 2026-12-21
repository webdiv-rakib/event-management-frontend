"use client";

import { useParams } from "next/navigation";
import { EventFormWizard } from "@/components/organizer/EventFormWizard";
import { ErrorState, PageLoader } from "@/components/ui/StateViews";
import { useEventById } from "@/hooks/useEvents";

export default function EditEventPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id || "";
  const { data, isLoading, isError, error, refetch } = useEventById(eventId);

  if (isLoading) {
    return <PageLoader label="Loading event details..." />;
  }

  if (isError || !data?.data) {
    return (
      <ErrorState
        title="Could not load event"
        message={
          error instanceof Error
            ? error.message
            : "This event may not exist or you may not have access to edit it."
        }
        onRetry={() => void refetch()}
      />
    );
  }

  return <EventFormWizard mode="edit" initialEvent={data.data} />;
}
