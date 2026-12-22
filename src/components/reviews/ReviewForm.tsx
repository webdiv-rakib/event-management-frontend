"use client";

import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { StarInput } from "@/components/reviews/StarInput";
import { useSubmitReview } from "@/hooks/useReviews";
import { ApiError } from "@/lib/axios";
import {
  REVIEW_COMMENT_MAX,
  reviewSchema,
  type ReviewFormValues,
} from "@/lib/review";

interface ReviewFormProps {
  eventId: string;
  eventTitle: string;
  /** Called once after the review is saved. */
  onSubmitted?: () => void;
}

export function ReviewForm({ eventId, eventTitle, onSubmitted }: ReviewFormProps) {
  const submit = useSubmitReview(eventId);
  const lock = useRef(false);
  // Own flag: reliable with the React Compiler, which can miss RHF's formState proxy updates.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  });

  const onSubmit = async (values: ReviewFormValues) => {
    if (lock.current) return; // double click / double Enter
    lock.current = true;
    setIsSubmitting(true);
    setServerError(null);
    try {
      await submit.mutateAsync({ rating: values.rating, comment: values.comment });
      setDone(true);
      onSubmitted?.();
    } catch (error) {
      // The server decides who may review: show exactly what it said.
      setServerError(
        error instanceof ApiError && error.message
          ? error.message
          : "We could not save your review. Please try again."
      );
    } finally {
      lock.current = false;
      setIsSubmitting(false);
    }
  };

  if (done) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-(--es-success-text)">
        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        Thanks! Your review has been posted.
      </p>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="flex flex-col gap-4" aria-label={`Review ${eventTitle}`}>
      <Controller
        control={control}
        name="rating"
        render={({ field }) => (
          <StarInput
            value={field.value}
            onChange={field.onChange}
            error={errors.rating?.message}
            disabled={isSubmitting}
          />
        )}
      />
      <div>
        <label htmlFor={`review-comment-${eventId}`} className="mb-1.5 block text-sm font-semibold">
          Your review
        </label>
        <textarea
          id={`review-comment-${eventId}`}
          rows={4}
          maxLength={REVIEW_COMMENT_MAX + 200}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.comment)}
          aria-describedby={errors.comment ? `review-comment-${eventId}-error` : undefined}
          placeholder="What was great? What could be better?"
          className="es-input h-auto min-h-28 py-3"
          {...register("comment")}
        />
        {errors.comment && (
          <p id={`review-comment-${eventId}-error`} role="alert" className="mt-1.5 text-[13px] text-(--es-danger-text)">
            {errors.comment.message}
          </p>
        )}
      </div>
      {serverError && (
        <p role="alert" className="rounded-[10px] bg-(--es-danger-bg) px-3 py-2 text-sm text-(--es-danger-text)">
          {serverError}
        </p>
      )}
      <div>
        <button type="submit" className="es-btn es-btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Posting…" : "Post review"}
        </button>
      </div>
    </form>
  );
}
