"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BarChart3, Download, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AttendeeTable } from "@/components/organizer/AttendeeTable";
import { BookingsOverview } from "@/components/organizer/BookingsOverview";
import {
  computeEventStats,
  MyEventsTable,
} from "@/components/organizer/MyEventsTable";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  useMyEvents,
  useOrganizerAttendees,
  useOrganizerBookings,
} from "@/hooks/useOrganizer";
import { downloadCsv } from "@/lib/csv";
import { cn, formatDate } from "@/lib/format";

export type OrganizerTab = "overview" | "events" | "bookings" | "attendees";

const TABS: Array<{ id: OrganizerTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "events", label: "My events" },
  { id: "bookings", label: "Bookings" },
  { id: "attendees", label: "Attendees" },
];

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

export function OrganizerDashboardClient({
  initialTab = "overview",
}: {
  initialTab?: OrganizerTab;
}) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<OrganizerTab>(initialTab);

  const { data: eventsRes } = useMyEvents({ page: 1, limit: 50, withSales: true });
  const { data: bookingsRes } = useOrganizerBookings();
  const { data: attendeesRes } = useOrganizerAttendees();

  const events = eventsRes?.data ?? [];
  const bookings = bookingsRes?.items ?? [];
  const attendees = attendeesRes?.items ?? [];

  const activeEventsCount = events.filter(
    (ev) => ev.status === "PUBLISHED"
  ).length;
  const ticketsFromEvents = events.reduce(
    (sum, ev) => sum + computeEventStats(ev).sold,
    0
  );
  const revenueFromEvents = events.reduce(
    (sum, ev) => sum + computeEventStats(ev).revenue,
    0
  );
  const revenueFromBookings = bookings
    .filter((b) => b.status === "CONFIRMED")
    .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

  const grossRevenue =
    revenueFromBookings > 0 ? revenueFromBookings : revenueFromEvents;
  const checkedInCount = attendees.filter(
    (a) => a.checkInStatus === "CHECKED_IN"
  ).length;

  const handleGlobalExport = () => {
    if (attendees.length > 0) {
      downloadCsv(
        "eventsphere-attendees.csv",
        [
          "Ticket Code",
          "Name",
          "Email",
          "Event",
          "Tier",
          "Paid (BDT)",
          "Payment Status",
          "Check-In Status",
        ],
        attendees.map((a) => [
          a.ticketCode,
          a.attendeeName,
          a.attendeeEmail,
          a.eventTitle,
          a.tierName,
          a.pricePaid,
          a.paymentStatus,
          a.checkInStatus,
        ])
      );
      toast.success(`Exported ${attendees.length} attendees to CSV`);
      return;
    }

    if (events.length > 0) {
      downloadCsv(
        "eventsphere-events-summary.csv",
        [
          "Title",
          "Category",
          "Status",
          "Start Date",
          "Venue",
          "Tickets Sold",
          "Capacity",
          "Revenue (BDT)",
        ],
        events.map((ev) => {
          const stats = computeEventStats(ev);
          return [
            ev.title,
            ev.category?.name || "",
            ev.status,
            formatDate(ev.startAt),
            ev.venueName || ev.city || "",
            stats.sold,
            stats.total,
            stats.revenue,
          ];
        })
      );
      toast.success(`Exported ${events.length} events summary to CSV`);
      return;
    }

    toast.error("No organizer data available to export yet");
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
            Organizer dashboard
          </h1>
          <p className="mt-1 text-sm text-(--es-muted)">
            Welcome back{user?.name ? `, ${user.name}` : ""}. Track your events,
            live bookings, attendees, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGlobalExport}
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

      {/* AI feedback summary shortcut (FE-19) */}
      <Link
        href="/organizer/ai-assistant"
        className="es-card flex items-center justify-between gap-4 p-5 hover:border-(--es-primary)"
      >
        <span className="flex items-center gap-3">
          <Sparkles className="h-6 w-6 shrink-0 text-(--es-primary)" />
          <span>
            <span className="block font-semibold text-(--es-ink)">
              AI feedback summary
            </span>
            <span className="text-sm text-(--es-muted)">
              Turn attendee reviews into sentiment highlights and improvements.
            </span>
          </span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-(--es-primary)" />
      </Link>

      {/* 4 EventSphere KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Gross revenue</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {formatBDT(grossRevenue)}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            Across {events.length} total events
          </p>
        </div>

        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Tickets sold</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {ticketsFromEvents.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            {bookings.filter((b) => b.status === "CONFIRMED").length} confirmed
            orders
          </p>
        </div>

        <div className="es-card p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-(--es-muted)">
              Checked in (live)
            </p>
            <Badge variant="success" pulseDot>
              Live
            </Badge>
          </div>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {checkedInCount.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            {attendees.length} total issued passes
          </p>
        </div>

        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Active events</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {activeEventsCount}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            {events.filter((ev) => ev.status === "DRAFT").length} drafts waiting
          </p>
        </div>
      </div>

      {/* Segmented View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[12px] bg-(--es-pill-bg) p-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "h-9 rounded-[9px] px-4 text-xs font-semibold transition sm:text-sm",
                activeTab === tab.id
                  ? "bg-(--es-surface) text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-(--es-muted) hover:text-(--es-ink)"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href={ROUTES.ORGANIZER_ANALYTICS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--es-link) hover:text-(--es-link-hover)"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          Open Recharts analytics (FE-06)
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Active Section Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <MyEventsTable compact />
          <BookingsOverview />
          <AttendeeTable events={events} />
        </div>
      )}

      {activeTab === "events" && <MyEventsTable />}
      {activeTab === "bookings" && <BookingsOverview />}
      {activeTab === "attendees" && <AttendeeTable events={events} />}
    </div>
  );
}
