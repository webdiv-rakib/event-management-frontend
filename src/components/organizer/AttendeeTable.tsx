"use client";

import { useMemo, useState } from "react";
import { Download, Info, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { useOrganizerAttendees } from "@/hooks/useOrganizer";
import { downloadCsv } from "@/lib/csv";
import { cn, formatDate } from "@/lib/format";
import type { EventItem } from "@/types/event";
import type { CheckInStatus } from "@/types/organizer";

const CHECKIN_TABS: Array<{ label: string; value?: CheckInStatus }> = [
  { label: "All", value: undefined },
  { label: "Checked in", value: "CHECKED_IN" },
  { label: "Not arrived", value: "NOT_ARRIVED" },
  { label: "Refunded", value: "REFUNDED" },
];

function getCheckInBadge(status: CheckInStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "CHECKED_IN":
      return { label: "Checked in", variant: "success" };
    case "NOT_ARRIVED":
      return { label: "Not arrived", variant: "neutral" };
    case "REFUNDED":
      return { label: "Refunded", variant: "warning" };
    case "CANCELLED":
      return { label: "Cancelled", variant: "danger" };
  }
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AT"
  );
}

export function AttendeeTable({ events }: { events: EventItem[] }) {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CheckInStatus | undefined>(
    undefined
  );

  const { data, isLoading } = useOrganizerAttendees({
    eventId: selectedEventId || undefined,
    status: statusFilter,
  });

  const endpointPending = data?.endpointPending ?? false;

  const filteredAttendees = useMemo(() => {
    const items = data?.items ?? [];
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter(
      (a) =>
        a.attendeeName.toLowerCase().includes(query) ||
        a.attendeeEmail.toLowerCase().includes(query) ||
        a.ticketCode.toLowerCase().includes(query) ||
        a.tierName.toLowerCase().includes(query)
    );
  }, [data?.items, search]);

  const handleExportCsv = () => {
    if (filteredAttendees.length === 0) {
      toast.error("No attendees to export yet");
      return;
    }

    const headers = [
      "Ticket Code",
      "Attendee Name",
      "Email",
      "Event",
      "Ticket Tier",
      "Price Paid (BDT)",
      "Payment Status",
      "Check-In Status",
      "Gate",
      "Checked In At",
    ];
    const rows = filteredAttendees.map((a) => [
      a.ticketCode,
      a.attendeeName,
      a.attendeeEmail,
      a.eventTitle,
      a.tierName,
      a.pricePaid,
      a.paymentStatus,
      a.checkInStatus,
      a.gate || "",
      a.checkedInAt ? formatDate(a.checkedInAt) : "",
    ]);

    downloadCsv("eventsphere-attendees.csv", headers, rows);
    toast.success(`Exported ${filteredAttendees.length} attendees to CSV`);
  };

  return (
    <div className="es-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--es-border-divider) px-5 py-4">
        <div>
          <h2 className="text-[16px] font-bold text-(--es-ink)">
            Attendee list
          </h2>
          <p className="text-xs text-(--es-muted)">
            Search by name, email, or ticket code and export CSV reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="es-btn es-btn-sm"
        >
          <Download className="h-3.5 w-3.5" />
          Export attendees CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--es-border-divider) bg-(--es-surface-subtle) px-5 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CHECKIN_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                "es-pill h-8 px-3 text-xs",
                statusFilter === tab.value && "es-pill-active"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Filter by event"
            className="h-9 rounded-[10px] border border-(--es-border-control) bg-(--es-surface) px-3 text-xs text-(--es-ink) outline-none focus:border-(--es-primary)"
          >
            <option value="">All events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-(--es-subtle)" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search attendee or ticket..."
              className="h-9 w-[220px] rounded-[10px] border border-(--es-border-control) bg-(--es-surface) pr-3 pl-8 text-xs text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary)"
            />
          </div>
        </div>
      </div>

      {endpointPending && (
        <div className="mx-5 mt-4 flex items-start gap-2 rounded-[10px] border border-(--es-rose-border) bg-(--es-rose-soft)/50 px-3.5 py-2.5 text-xs text-(--es-secondary)">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--es-link)" />
          <span>
            Waiting on backend attendee reporting endpoint (
            <code className="font-mono">GET /organizer/attendees</code> —
            BE-18). Once merged, check-in status and CSV exports populate
            automatically.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-12 animate-pulse rounded-[10px] bg-(--es-pill-bg)"
            />
          ))}
        </div>
      ) : filteredAttendees.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No attendees found"
            description={
              search || statusFilter || selectedEventId
                ? "Try adjusting your search or filters."
                : "Attendees with issued QR tickets will appear here."
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-(--es-border-table) bg-(--es-surface-subtle) text-xs font-semibold text-(--es-muted)">
              <tr>
                <th className="px-5 py-3">Attendee</th>
                <th className="px-4 py-3">Event &amp; tier</th>
                <th className="px-4 py-3">Ticket code</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Check-in</th>
                <th className="px-5 py-3 text-right">Gate / Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--es-border-divider)">
              {filteredAttendees.map((attendee) => {
                const badge = getCheckInBadge(attendee.checkInStatus);
                return (
                  <tr
                    key={attendee.id}
                    className="transition hover:bg-(--es-surface-subtle)"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-(--es-blue-soft) text-[11px] font-bold text-(--es-blue)">
                          {getInitials(attendee.attendeeName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-(--es-ink)">
                            {attendee.attendeeName}
                          </p>
                          <p className="truncate text-xs text-(--es-muted)">
                            {attendee.attendeeEmail}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-(--es-ink)">
                        {attendee.eventTitle}
                      </p>
                      <p className="text-xs text-(--es-muted)">
                        {attendee.tierName}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-(--es-ink)">
                      {attendee.ticketCode}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          attendee.paymentStatus === "SUCCEEDED" ||
                          attendee.paymentStatus === "PAID"
                            ? "success"
                            : "warning"
                        }
                      >
                        {attendee.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-(--es-muted)">
                      {attendee.checkedInAt ? (
                        <div>
                          <p className="font-medium text-(--es-ink)">
                            {attendee.gate || "Main gate"}
                          </p>
                          <p>{formatDate(attendee.checkedInAt)}</p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
