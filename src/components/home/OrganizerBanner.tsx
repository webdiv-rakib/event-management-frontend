import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ROUTES } from "@/config/navigation";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function OrganizerBanner() {
  return (
    <section
      aria-labelledby="organizer-banner-heading"
      className="mx-auto w-full max-w-[1320px] px-4 pb-14 sm:px-6 lg:px-10"
    >
      <div className="flex flex-wrap items-center gap-7 rounded-[20px] border border-(--es-border) bg-(--es-dark) p-6 text-white sm:p-10">
        <div className="flex flex-[1_1_320px] flex-col gap-3">
          <span className="text-[13px] font-semibold text-(--es-chart-mid)">
            For organizers
          </span>
          <h2
            id="organizer-banner-heading"
            className="text-2xl font-bold tracking-[-0.02em] sm:text-[30px]"
          >
            Run your next event on EventSphere
          </h2>
          <p className="max-w-[560px] text-[15px] leading-[1.6] text-white/80">
            Multi-tier tickets, promo codes, a live sales dashboard, QR check-in
            for your gate staff and AI-written post-event summaries. Apply once,
            get approved, start selling.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`${ROUTES.REGISTER}?role=organizer`}
            className={`es-btn es-btn-primary ${FOCUS}`}
          >
            Apply as organizer
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={ROUTES.ORGANIZER_DASHBOARD}
            className={`es-btn !border-(--es-border-ghost-dark) !bg-transparent !text-white hover:!bg-white/10 ${FOCUS}`}
          >
            See the dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
