import Link from "next/link";
import { BarChart3, Download, Plus, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";

// FE-05 (Rakib): Replace with full Organizer Dashboard (my events, bookings, attendee table, CSV export)
export default function OrganizerDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#141826]">
              Organizer dashboard
            </h1>
            <Badge variant="info">FE-05 Ready</Badge>
          </div>
          <p className="mt-1 text-sm text-[#5C6370]">
            Manage your events, track live bookings, export attendees, and view revenue analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" disabled className="es-btn es-btn-sm">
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Gross revenue", value: "৳0" },
          { label: "Tickets sold", value: "0" },
          { label: "Checked in (live)", value: "0" },
          { label: "Active events", value: "0" },
        ].map((kpi) => (
          <div key={kpi.label} className="es-card p-5">
            <p className="text-xs font-medium text-[#5C6370]">{kpi.label}</p>
            <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-[#141826]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Link
          href={ROUTES.ORGANIZER_CREATE_EVENT}
          className="es-card group flex items-start gap-4 p-5 transition hover:border-[#F3B4C4]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FDE7EC] text-[#E8194F]">
            <Ticket className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[#141826] group-hover:text-[#D61F4E]">
              Create / Edit event form (FE-04)
            </h2>
            <p className="mt-1 text-sm text-[#5C6370]">
              Multi-step wizard with React Hook Form + Zod and dynamic ticket tiers.
            </p>
          </div>
        </Link>

        <Link
          href={ROUTES.ORGANIZER_ANALYTICS}
          className="es-card group flex items-start gap-4 p-5 transition hover:border-[#F3B4C4]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E8EFFE] text-[#2952CC]">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[#141826] group-hover:text-[#D61F4E]">
              Analytics with Recharts (FE-06)
            </h2>
            <p className="mt-1 text-sm text-[#5C6370]">
              Sales velocity, revenue by ticket tier, and check-in conversion charts.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
