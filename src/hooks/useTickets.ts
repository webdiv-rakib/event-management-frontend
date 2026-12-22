"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isBookingApiEnabled } from "@/services/booking.service";
import { ticketService } from "@/services/ticket.service";

export const MY_TICKETS_QUERY_KEY = ["my-tickets"] as const;
export const MY_ORDERS_QUERY_KEY = ["my-orders"] as const;

export function useMyTickets(enabled = true) {
  return useQuery({
    queryKey: MY_TICKETS_QUERY_KEY,
    queryFn: ticketService.getMyTickets,
    enabled: enabled && isBookingApiEnabled(),
    staleTime: 30 * 1000,
    retry: false,
  });
}

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: MY_ORDERS_QUERY_KEY,
    queryFn: ticketService.getMyOrders,
    enabled: enabled && isBookingApiEnabled(),
    staleTime: 30 * 1000,
    retry: false,
  });
}

/** Sends a whole-booking refund request, then refreshes tickets and orders. */
export function useRequestRefund() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, reason }: { bookingId: string; reason: string }) =>
      ticketService.requestRefund(bookingId, reason),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: MY_ORDERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: MY_TICKETS_QUERY_KEY });
    },
  });
}
