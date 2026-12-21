import { CalendarPlus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";

// FE-04 (Rakib): Replace with 5-step Create/Edit Event form (React Hook Form + Zod)
export default function CreateEventPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#141826]">
            Create event
          </h1>
          <Badge variant="info">FE-04 Ready</Badge>
        </div>
        <p className="mt-1 text-sm text-[#5C6370]">
          Configure event basics, venue &amp; schedule, ticket tiers, promo codes, and publish.
        </p>
      </div>

      <EmptyState
        icon={<CalendarPlus className="h-5 w-5" />}
        title="Event creation wizard scaffold ready"
        description="The 5-step React Hook Form + Zod form with multi-tier ticket builder will be implemented in FE-04."
        actionLabel="Back to organizer dashboard"
        actionHref={ROUTES.ORGANIZER_DASHBOARD}
      />
    </div>
  );
}
