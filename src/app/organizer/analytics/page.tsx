import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";

// FE-06 (Rakib): Replace with Organizer Analytics page powered by Recharts
export default function OrganizerAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#141826]">
            Analytics
          </h1>
          <Badge variant="info">FE-06 Ready</Badge>
        </div>
        <p className="mt-1 text-sm text-[#5C6370]">
          Track ticket sales velocity, revenue by tier, and live check-in performance.
        </p>
      </div>

      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title="Analytics workspace scaffold ready"
        description="KPI summary cards and responsive Recharts visualizations will be implemented in FE-06."
        actionLabel="Back to organizer dashboard"
        actionHref={ROUTES.ORGANIZER_DASHBOARD}
      />
    </div>
  );
}
