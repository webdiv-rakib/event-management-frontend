import { MyEventsTable } from "@/components/organizer/MyEventsTable";

export default function OrganizerEventsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
          My events
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Create, edit, publish, cancel, and monitor all events you manage.
        </p>
      </div>

      <MyEventsTable />
    </div>
  );
}
