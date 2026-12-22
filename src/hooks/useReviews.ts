"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isEventsApiEnabled } from "@/services/public-event.service";
import { reviewService } from "@/services/review.service";
import type { SubmitReviewInput } from "@/types/review";

export const REVIEWS_QUERY_KEY = (eventId: string) => ["reviews", eventId] as const;

export function useEventReviews(eventId: string | null, page: number) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY(eventId ?? ""), page],
    queryFn: () => reviewService.getReviews(eventId as string, page),
    enabled: Boolean(eventId) && isEventsApiEnabled(),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    retry: false,
  });
}

/** Submits a review, then refreshes the average and every page of the list. */
export function useSubmitReview(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitReviewInput) => reviewService.submitReview(eventId, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY(eventId) }),
  });
}
