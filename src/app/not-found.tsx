import Link from "next/link";
import { Compass } from "lucide-react";
import { ROUTES } from "@/config/navigation";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-(--es-rose-soft) text-(--es-primary)">
        <Compass className="h-6 w-6" />
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-(--es-link)">
        404 &middot; Page not found
      </p>
      <h1 className="mt-2 text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-2 text-sm text-(--es-muted)">
        The link may be broken or the event page has moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={ROUTES.HOME} className="es-btn es-btn-primary es-btn-sm">
          Back to home
        </Link>
        <Link href={ROUTES.EVENTS} className="es-btn es-btn-sm">
          Explore events
        </Link>
      </div>
    </div>
  );
}
