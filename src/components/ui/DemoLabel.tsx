import { sourceOf, type DataArea } from "@/lib/data-mode";

/**
 * The only place the UI mentions demo data: a small label shown while any of
 * the listed areas is using demo data. Nothing else in the UI knows.
 */
export function DemoLabel({ areas, bare = false }: { areas: DataArea[]; /** Inside a padded container already. */ bare?: boolean }) {
  if (!areas.some((area) => sourceOf(area) === "demo")) return null;
  const pill = (
    <span
      title="These pages show sample content, not real events or bookings."
      className="inline-flex h-6 items-center rounded-full bg-(--es-warning-bg) px-2.5 text-xs font-semibold text-(--es-warning-text)"
    >
      Demo data
    </span>
  );
  if (bare) return <div className="mb-3">{pill}</div>;
  return <div className="mx-auto w-full max-w-[1240px] px-4 pt-3 sm:px-6 lg:px-10">{pill}</div>;
}
