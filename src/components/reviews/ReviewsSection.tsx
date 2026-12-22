"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquareText } from "lucide-react";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { Stars } from "@/components/reviews/Stars";
import { ErrorState } from "@/components/ui/StateViews";
import { useAuth } from "@/context/AuthContext";
import { useEventReviews } from "@/hooks/useReviews";
import { useMyTickets } from "@/hooks/useTickets";
import { loginUrlFor } from "@/lib/checkout";
import { cn } from "@/lib/format";
import { formatReviewDate } from "@/lib/review";
import { isBookingApiEnabled } from "@/services/booking.service";
import { isEventsApiEnabled } from "@/services/public-event.service";
import type { Review, ReviewSummary } from "@/types/review";

function ReviewItem({ review, mine }: { review: Review; mine: boolean }) {
  return (
    <li className="es-card flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold [overflow-wrap:anywhere]">{review.authorName}</span>
        {mine && <span className="es-chip">Your review</span>}
        <Stars value={review.rating} size={15} />
        <span className="text-[13px] text-(--es-muted)">{formatReviewDate(review.createdAt)}</span>
      </div>
      {/* Plain text only: React escapes it, so any markup the user typed is shown literally. */}
      {review.comment && (
        <p className="text-[15px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{review.comment}</p>
      )}
    </li>
  );
}

function Summary({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="es-card flex flex-wrap items-center gap-6 p-[18px]">
      <div>
        <div className="text-4xl font-bold">{summary.average !== null ? summary.average.toFixed(1) : "—"}</div>
        {summary.average !== null && <Stars value={summary.average} size={18} />}
        <div className="mt-1 text-xs text-(--es-muted)">
          {summary.count} {summary.count === 1 ? "review" : "reviews"}
        </div>
      </div>
      {summary.breakdown && summary.count > 0 && (
        <ul
          aria-label="Rating breakdown"
          className="flex min-w-[220px] flex-1 flex-col gap-1.5 border-(--es-border-divider) sm:border-l sm:pl-6"
        >
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const n = summary.breakdown?.[star] ?? 0;
            const pct = Math.round((n / summary.count) * 100);
            return (
              <li key={star} className="flex items-center gap-2 text-[13px]">
                <span className="w-12 shrink-0 text-(--es-muted)">{star} {star === 1 ? "star" : "stars"}</span>
                <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-(--es-track)" aria-hidden="true">
                  <span className="block h-full rounded-full bg-(--es-amber-bar)" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-8 shrink-0 text-right text-(--es-muted)">{n}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface ReviewsSectionProps {
  eventId: string;
  eventTitle: string;
  eventEnded: boolean;
}

export function ReviewsSection({ eventId, eventTitle, eventEnded }: ReviewsSectionProps) {
  const enabled = isEventsApiEnabled();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const [page, setPage] = useState(1);
  const list = useEventReviews(eventId, page);
  const first = useEventReviews(eventId, 1);
  const bookingOn = isBookingApiEnabled();
  const tickets = useMyTickets(isAuthenticated && eventEnded);

  // Flag off: no section at all, and (above) no request is made.
  if (!enabled) return null;

  const myReview =
    first.data?.myReview ??
    first.data?.reviews.find((r) => r.userId === "me" || (user && r.userId === user.id)) ??
    null;
  const attended = (tickets.data ?? []).some(
    (t) => t.event.id === eventId && (t.status === "VALID" || t.status === "CHECKED_IN")
  );
  const data = list.data;

  let composer: React.ReactNode = null;
  if (eventEnded) {
    if (!isAuthenticated) {
      composer = (
        <p className="text-sm text-(--es-muted)">
          Were you there?{" "}
          <Link href={loginUrlFor(pathname)} className="font-semibold text-(--es-link) hover:text-(--es-link-hover)">
            Sign in
          </Link>{" "}
          to review this event.
        </p>
      );
    } else if (myReview) {
      composer = null; // shown in the list below, marked as theirs
    } else if (bookingOn && tickets.isPending) {
      composer = <div className="h-24 animate-pulse rounded-[14px] bg-(--es-track)" role="status" aria-label="Checking your tickets" />;
    } else if (attended) {
      composer = (
        <div className="es-card p-5">
          <h3 className="mb-3 text-base font-bold">Write a review</h3>
          <ReviewForm eventId={eventId} eventTitle={eventTitle} />
        </div>
      );
    } else if (bookingOn && !tickets.isError) {
      composer = (
        <p className="text-sm text-(--es-muted)">Only people who held a ticket for this event can review it.</p>
      );
    }
  }

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-4">
      <h2 id="reviews-heading" className="text-xl font-bold">
        Reviews
      </h2>

      {list.isPending ? (
        <div className="h-32 animate-pulse rounded-[20px] bg-(--es-track)" role="status" aria-label="Loading reviews" />
      ) : list.isError || !data ? (
        <ErrorState
          title="Could not load reviews"
          message="The rest of this page is not affected. Try again in a moment."
          onRetry={() => void list.refetch()}
        />
      ) : (
        <>
          <Summary summary={data.summary} />
          {composer}
          {data.reviews.length === 0 ? (
            <div className="es-card flex flex-col items-center gap-2 p-8 text-center">
              <MessageSquareText className="h-6 w-6 text-(--es-muted)" aria-hidden="true" />
              <p className="font-semibold">No reviews yet</p>
              <p className="text-sm text-(--es-muted)">
                {eventEnded
                  ? "Be the first to share how it went."
                  : "Reviews open once the event has ended."}
              </p>
            </div>
          ) : (
            <>
              <ul className={cn("flex flex-col gap-3", list.isPlaceholderData && "opacity-60")} aria-label="Reviews">
                {data.reviews.map((review) => (
                  <ReviewItem
                    key={review.id}
                    review={review}
                    mine={review.userId === "me" || Boolean(user && review.userId === user.id)}
                  />
                ))}
              </ul>
              {data.totalPages > 1 && (
                <nav aria-label="Reviews pages" className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    className="es-btn es-btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
                  </button>
                  <span className="text-[13px] text-(--es-muted)" aria-live="polite">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="es-btn es-btn-sm"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}
          {myReview && !data.reviews.some((r) => r.id === myReview.id) && (
            <ul aria-label="Your review"><ReviewItem review={myReview} mine /></ul>
          )}
        </>
      )}
    </section>
  );
}
