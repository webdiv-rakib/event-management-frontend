"use client";

import { useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { AiFeedbackSummaryCard } from "@/components/organizer/AiFeedbackSummaryCard";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import { useSummarizeFeedbackMutation } from "@/hooks/useAi";
import { useMyEvents } from "@/hooks/useOrganizer";
import { ApiError } from "@/lib/axios";

export function AiAssistantClient() {
  const [selectedEventId, setSelectedEventId] = useState("");
  const summarize = useSummarizeFeedbackMutation();

  const { data: eventsRes, isLoading: eventsLoading } = useMyEvents({
    page: 1,
    limit: 50,
  });
  const events = useMemo(() => eventsRes?.data ?? [], [eventsRes?.data]);
  const effectiveEventId = selectedEventId || events[0]?.id || "";

  if (eventsLoading) return <PageLoader label="Loading your events…" />;

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="Create an event and collect attendee reviews — its AI feedback summary will live here."
        actionLabel="Create event"
        actionHref="/organizer/events/new"
      />
    );
  }

  const error = summarize.error;
  const isPending404 =
    error instanceof ApiError && error.statusCode === 404;
  const isRateLimited =
    error instanceof ApiError && error.statusCode === 429;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
          <Sparkles className="h-6 w-6 text-(--es-primary)" />
          AI assistant
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Summarize post-event attendee feedback — sentiment, ratings, and
          concrete improvements for your next edition.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-[240px] flex-1 sm:max-w-sm">
          <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
            Event
          </span>
          <select
            value={effectiveEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Select event to summarize feedback for"
            className="h-10 w-full rounded-[10px] border border-(--es-border-control) bg-(--es-surface) px-3 text-sm font-medium text-(--es-ink) outline-none focus:border-(--es-primary)"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!effectiveEventId || summarize.isPending}
          onClick={() => summarize.mutate(effectiveEventId)}
          className="es-btn es-btn-primary h-10 disabled:opacity-50"
        >
          {summarize.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {summarize.isPending ? "Summarizing…" : "Summarize feedback"}
        </button>
      </div>

      {summarize.isPending ? (
        <PageLoader label="Reading attendee feedback…" />
      ) : summarize.isSuccess && summarize.data ? (
        <AiFeedbackSummaryCard summary={summarize.data} />
      ) : isPending404 ? (
        <EmptyState
          title="AI summaries aren't available yet"
          description="The feedback AI endpoint (BE-20) hasn't landed. This page will light up automatically once it ships."
        />
      ) : isRateLimited ? (
        <p className="rounded-[10px] bg-(--es-warning-bg) px-4 py-3 text-sm text-(--es-warning-text)">
          AI is rate-limited right now — wait a moment and try summarizing
          again.
        </p>
      ) : error ? (
        <ErrorState
          title="Could not summarize feedback"
          message={
            error instanceof Error ? error.message : "Please try again."
          }
          onRetry={() => summarize.mutate(effectiveEventId)}
        />
      ) : (
        <EmptyState
          title="Nothing summarized yet"
          description="Pick an event and hit “Summarize feedback” to turn attendee reviews into highlights and next steps."
        />
      )}
    </div>
  );
}
