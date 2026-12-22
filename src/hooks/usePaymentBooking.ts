"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BOOKING_QUERY_KEY } from "@/hooks/useBooking";
import { bookingService } from "@/services/booking.service";

export const PAYMENT_POLL_MS = 3000;
/** Server checks allowed per round before the page stops and offers "Check again". */
export const MAX_PAYMENT_CHECKS = 10;

/**
 * Loads the booking for a payment result page. While the server still says
 * PENDING it re-checks every few seconds, at most MAX_PAYMENT_CHECKS times
 * since `baseline` (the check count when the user last asked to try again).
 * `checks` is how many checks have finished in the current round.
 */
export function usePaymentBooking(id: string, baseline: number) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: BOOKING_QUERY_KEY(id),
    queryFn: () => bookingService.getBooking(id),
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: (q) =>
      q.state.data?.status === "PENDING" &&
      q.state.dataUpdateCount - baseline < MAX_PAYMENT_CHECKS
        ? PAYMENT_POLL_MS
        : false,
  });
  const total = queryClient.getQueryState(BOOKING_QUERY_KEY(id))?.dataUpdateCount ?? 0;
  return { query, total, checks: total - baseline };
}
