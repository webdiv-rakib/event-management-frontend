"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Ban,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import {
  useDeleteEventMutation,
  useMyEvents,
  useUpdateEventStatusMutation,
} from "@/hooks/useOrganizer";
import { downloadCsv } from "@/lib/csv";
import { cn, formatDate } from "@/lib/format";
import type { EventItem, EventStatus } from "@/types/event";

const STATUS_TABS: Array<{ label: string; value?: EventStatus }> = [
  { label: "All", value: undefined },
  { label: "Published", value: "PUBLISHED" },
  { label: "Pending", value: "PENDING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Completed", value: "COMPLETED" },
];

function getStatusBadge(status: EventStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "PUBLISHED":
      return { label: "Published", variant: "success" };
    case "PENDING_APPROVAL":
      return { label: "Pending", variant: "warning" };
    case "APPROVED":
      return { label: "Approved", variant: "info" };
    case "CANCELLED":
      return { label: "Cancelled", variant: "danger" };
    case "REJECTED":
      return { label: "Rejected", variant: "danger" };
    case "COMPLETED":
      return { label: "Completed", variant: "info" };
    default:
      return { label: "Draft", variant: "neutral" };
  }
}

export function computeEventStats(event: EventItem): {
  sold: number;
  total: number;
  revenue: number;
} {
  const tiers = event.ticketTypes ?? [];
  const sold = tiers.reduce((sum, t) => sum + Number(t.soldQuantity || 0), 0);
  const tierTotal = tiers.reduce(
    (sum, t) => sum + Number(t.totalQuantity || 0),
    0
  );
  const revenue = tiers.reduce(
    (sum, t) => sum + Number(t.soldQuantity || 0) * Number(t.price || 0),
    0
  );
  return {
    sold,
    total: tierTotal || Number(event.capacity || 0),
    revenue,
  };
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

export function MyEventsTable({ compact = false }: { compact?: boolean }) {
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatus | undefined>(
    undefined
  );
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<EventItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useMyEvents({
    page,
    limit: compact ? 5 : 10,
    status: statusFilter,
    search: appliedSearch || undefined,
    sortBy: "createdAt",
    sortOrder: "desc",
    withSales: true,
  });

  const deleteMutation = useDeleteEventMutation();
  const statusMutation = useUpdateEventStatusMutation();

  const events = data?.data ?? [];
  const meta = data?.meta;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleStatusChange = async (
    event: EventItem,
    nextStatus: "PUBLISHED" | "CANCELLED"
  ) => {
    try {
      await statusMutation.mutateAsync({ id: event.id, status: nextStatus });
      toast.success(
        `"${event.title}" marked as ${nextStatus.toLowerCase()}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update event status"
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success(`Deleted "${pendingDelete.title}".`);
      setPendingDelete(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete event"
      );
    }
  };

  const handleExportEventsCsv = () => {
    if (events.length === 0) {
      toast.error("No events to export");
      return;
    }

    const headers = [
      "Title",
      "Category",
      "Status",
      "Format",
      "Venue/City",
      "Start Date",
      "Tickets Sold",
      "Capacity",
      "Estimated Revenue (BDT)",
    ];
    const rows = events.map((ev) => {
      const stats = computeEventStats(ev);
      return [
        ev.title,
        ev.category?.name || "",
        ev.status,
        ev.format,
        [ev.venueName, ev.city].filter(Boolean).join(", "),
        formatDate(ev.startAt),
        stats.sold,
        stats.total,
        stats.revenue,
      ];
    });

    downloadCsv("eventsphere-my-events.csv", headers, rows);
    toast.success(`Exported ${events.length} events to CSV`);
  };

  return (
    <div className="es-card overflow-hidden">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F1F3] px-5 py-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#141826]">Your events</h2>
          <p className="text-xs text-[#5C6370]">
            Track status, ticket sell-through, and edit or publish listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportEventsCsv}
            className="es-btn es-btn-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <Link
            href={ROUTES.ORGANIZER_CREATE_EVENT}
            className="es-btn es-btn-primary es-btn-sm"
          >
            <Plus className="h-4 w-4" />
            Create event
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F1F3] bg-[#FAFAFB] px-5 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={cn("es-pill h-8 px-3 text-xs", active && "es-pill-active")}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A909B]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search your events..."
            className="h-9 w-[220px] rounded-[10px] border border-[#E1E4E8] bg-white pr-3 pl-8 text-xs text-[#141826] outline-none placeholder:text-[#8A909B] focus:border-[#E8194F]"
          />
        </form>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-[10px] bg-[#F1F2F4]"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="p-5">
          <ErrorState
            title="Could not load your events"
            message={
              error instanceof Error
                ? error.message
                : "Please check your connection and try again."
            }
            onRetry={() => void refetch()}
          />
        </div>
      ) : events.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Calendar className="h-5 w-5" />}
            title="No events found"
            description={
              appliedSearch || statusFilter
                ? "Try clearing your search or status filter."
                : "Create your first event with multi-tier tickets to start selling."
            }
            actionLabel="Create your first event"
            actionHref={ROUTES.ORGANIZER_CREATE_EVENT}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E9EBEE] bg-[#FAFAFB] text-xs font-semibold text-[#5C6370]">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tickets sold</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1F3]">
              {events.map((event) => {
                const badge = getStatusBadge(event.status);
                const stats = computeEventStats(event);
                const pct =
                  stats.total > 0
                    ? Math.min(Math.round((stats.sold / stats.total) * 100), 100)
                    : 0;
                const isMutatingThis =
                  statusMutation.isPending &&
                  statusMutation.variables?.id === event.id;

                return (
                  <tr
                    key={event.id}
                    className="transition hover:bg-[#FAFAFB]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FDE7EC] text-[#E8194F]">
                          <Calendar className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/organizer/events/${event.id}/edit`}
                            className="block truncate font-semibold text-[#141826] hover:text-[#D61F4E]"
                          >
                            {event.title}
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#5C6370]">
                            <span>{formatDate(event.startAt)}</span>
                            {(event.venueName || event.city) && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {[event.venueName, event.city]
                                  .filter(Boolean)
                                  .join(", ")}
                              </span>
                            )}
                            {event.category?.name && (
                              <span className="es-chip h-5 px-1.5 text-[11px]">
                                {event.category.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="w-[150px]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#141826]">
                            {stats.sold}
                          </span>
                          <span className="text-[#5C6370]">
                            / {stats.total || "—"} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F1F3]">
                          <div
                            className="h-full rounded-full bg-[#E8194F]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-semibold text-[#141826]">
                      {formatBDT(stats.revenue)}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/organizer/events/${event.id}/edit`}
                          className="es-btn es-btn-sm h-8 px-2.5 text-xs"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </Link>

                        {event.status === "APPROVED" && (
                          <button
                            type="button"
                            disabled={isMutatingThis}
                            onClick={() =>
                              void handleStatusChange(event, "PUBLISHED")
                            }
                            className="es-btn es-btn-sm h-8 border-[#C8EAD6] bg-[#E5F5EC] px-2.5 text-xs text-[#0B6635] hover:bg-[#D4EEDF]"
                          >
                            {isMutatingThis ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Send className="h-3 w-3" />
                            )}
                            Publish
                          </button>
                        )}

                        {event.status === "PUBLISHED" && (
                          <button
                            type="button"
                            disabled={isMutatingThis}
                            onClick={() =>
                              void handleStatusChange(event, "CANCELLED")
                            }
                            className="es-btn es-btn-sm h-8 px-2.5 text-xs text-[#7F4C00] hover:bg-[#FFF1D6]"
                          >
                            {isMutatingThis ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Ban className="h-3 w-3" />
                            )}
                            Cancel
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setPendingDelete(event)}
                          aria-label={`Delete ${event.title}`}
                          className="es-icon-btn h-8 w-8 hover:border-[#F3B4C4] hover:bg-[#FDE6EB] hover:text-[#A80E36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#F0F1F3] px-5 py-3 text-xs text-[#5C6370]">
          <span>
            Page <strong className="text-[#141826]">{meta.page}</strong> of{" "}
            <strong className="text-[#141826]">{meta.totalPages}</strong> (
            {meta.total} total)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="es-btn es-btn-sm h-8 px-2.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="es-btn es-btn-sm h-8 px-2.5 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141826]/40 p-4">
          <div className="w-full max-w-md rounded-[16px] border border-[#E6E8EC] bg-white p-6 shadow-xl">
            <h3 className="text-[18px] font-bold text-[#141826]">
              Delete event?
            </h3>
            <p className="mt-2 text-sm text-[#5C6370]">
              Are you sure you want to delete{" "}
              <strong className="text-[#141826]">{pendingDelete.title}</strong>?
              This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setPendingDelete(null)}
                className="es-btn es-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => void handleConfirmDelete()}
                className="es-btn es-btn-primary es-btn-sm"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Delete event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
