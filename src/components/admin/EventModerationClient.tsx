"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import { useModerationEvents, useModerateEventMutation } from "@/hooks/useAdmin";
import { cn, formatDateTime } from "@/lib/format";
import type { ModerationStatusFilter } from "@/types/admin";

const FILTERS: Array<{ value: ModerationStatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING_APPROVAL", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Rejected" },
];

function eventStatusBadge(status: string) {
  switch (status) {
    case "PUBLISHED":
      return <Badge variant="success">PUBLISHED</Badge>;
    case "APPROVED":
      return <Badge variant="info">APPROVED</Badge>;
    case "PENDING_APPROVAL":
      return <Badge variant="warning">PENDING</Badge>;
    case "REJECTED":
      return <Badge variant="danger">REJECTED</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function EventModerationClient() {
  const [filter, setFilter] = useState<ModerationStatusFilter>("PENDING_APPROVAL");
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const query = useModerationEvents(filter);
  const moderate = useModerateEventMutation();

  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const rejectTarget = items.find((item) => item.id === rejectTargetId) ?? null;

  const approve = (id: string, title: string) => {
    moderate.mutate(
      { id, action: "approve" },
      {
        onSuccess: () => toast.success(`"${title}" approved. The organizer can publish it now.`),
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Action failed"),
      },
    );
  };

  const confirmReject = () => {
    if (!rejectTarget) return;
    moderate.mutate(
      {
        id: rejectTarget.id,
        action: "reject",
        reason: rejectReason || undefined,
      },
      {
        onSuccess: () => {
          toast.success(`"${rejectTarget.title}" rejected`);
          setRejectTargetId(null);
          setRejectReason("");
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : "Action failed"),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
          <CalendarDays className="h-6 w-6 text-(--es-primary)" />
          Event moderation
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Approve submitted events for publishing or reject them with a reason.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            onClick={() => setFilter(option.value)}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-semibold transition",
              filter === option.value
                ? "bg-(--es-ink) text-(--es-surface)"
                : "border border-(--es-border-control) bg-(--es-surface) text-(--es-ink) hover:bg-(--es-surface-subtle)",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <PageLoader label="Loading events…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load events"
          message={
            query.error instanceof Error ? query.error.message : "Please try again."
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.data?.endpointPending ? (
        <EmptyState
          title="Event moderation isn't available yet"
          description="The admin backend endpoint (BE-07) hasn't landed. This queue will populate automatically once it ships — no action needed here."
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No events in this filter"
          description="Nothing awaiting moderation right now."
        />
      ) : (
        <div className="es-card divide-y divide-(--es-border-header) overflow-hidden">
          {items.map((event) => {
            const isPending =
              moderate.isPending && moderate.variables?.id === event.id;
            return (
              <div
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-(--es-ink)">
                    {event.title}
                  </p>
                  <p className="text-xs text-(--es-muted)">
                    {event.venueName ?? event.city} ·{" "}
                    {formatDateTime(event.startAt)}
                    {event.rejectionReason
                      ? ` · Rejected: ${event.rejectionReason}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {eventStatusBadge(event.status)}
                  {event.status === "PENDING_APPROVAL" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => approve(event.id, event.title)}
                      className="es-btn es-btn-primary es-btn-sm disabled:opacity-50"
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      Approve
                    </button>
                  ) : null}
                  {event.status === "PENDING_APPROVAL" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setRejectTargetId(event.id)}
                      className="inline-flex h-8 items-center rounded-lg border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-semibold text-(--es-danger-text) hover:bg-(--es-danger-bg) disabled:opacity-50"
                    >
                      Reject
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rejectTarget ? (
        <Modal
          title={`Reject "${rejectTarget.title}"`}
          onClose={() => setRejectTargetId(null)}
          busy={moderate.isPending}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
                Rejection reason <span className="text-(--es-muted)">(optional)</span>
              </span>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                placeholder="Tell the organizer what needs to change…"
                className="w-full rounded-[10px] border border-(--es-border-input) bg-(--es-surface) px-3 py-2 text-sm text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary)"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={moderate.isPending}
                onClick={() => setRejectTargetId(null)}
                className="inline-flex h-9 items-center rounded-lg border border-(--es-border-control) bg-(--es-surface) px-4 text-sm font-semibold text-(--es-ink) hover:bg-(--es-surface-subtle) disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={moderate.isPending}
                onClick={confirmReject}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-(--es-primary) px-4 text-sm font-semibold text-white hover:bg-(--es-primary-hover) disabled:opacity-50"
              >
                {moderate.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Reject event
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
