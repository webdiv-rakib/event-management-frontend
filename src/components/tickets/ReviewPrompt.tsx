"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { Stars } from "@/components/reviews/Stars";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useEventReviews } from "@/hooks/useReviews";
import { formatReviewDate } from "@/lib/review";
import { isEventsApiEnabled } from "@/services/public-event.service";
import type { Ticket } from "@/types/ticket";

/**
 * Shown on a Past ticket. Reviews use the events flag: when it is off nothing
 * renders and nothing is requested. The server decides who may review.
 */
export function ReviewPrompt({ ticket }: { ticket: Ticket }) {
  const eventId = ticket.event.id;
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { data } = useEventReviews(eventId, 1);
  if (!isEventsApiEnabled() || !eventId || !data) return null;

  const mine =
    data.myReview ?? data.reviews.find((r) => r.userId === "me" || (user && r.userId === user.id)) ?? null;

  return (
    <div className="border-t border-(--es-border-divider) px-5 py-4 sm:px-6">
      {mine ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-sm font-semibold">Your review</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Stars value={mine.rating} />
            <span className="text-[13px] text-(--es-muted)">{formatReviewDate(mine.createdAt)}</span>
          </div>
          {mine.comment && <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{mine.comment}</p>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-[200px] flex-1 text-sm text-(--es-muted)">How was {ticket.event.title}?</p>
          <button type="button" className="es-btn es-btn-sm" onClick={() => setOpen(true)}>
            <Star className="h-4 w-4" aria-hidden="true" />
            Write a review
          </button>
        </div>
      )}
      {open && (
        <Modal title={`Review ${ticket.event.title}`} onClose={() => setOpen(false)}>
          <ReviewForm eventId={eventId} eventTitle={ticket.event.title} />
        </Modal>
      )}
    </div>
  );
}
