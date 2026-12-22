"use client";

import { useQuery } from "@tanstack/react-query";
import { isBookingApiEnabled } from "@/services/booking.service";
import { ticketService } from "@/services/ticket.service";

export const MY_TICKETS_QUERY_KEY = ["my-tickets"] as const;
export const MY_ORDERS_QUERY_KEY = ["my-orders"] as const;

export function useMyTickets() {
  return useQuery({
    queryKey: MY_TICKETS_QUERY_KEY,
    queryFn: ticketService.getMyTickets,
    enabled: isBookingApiEnabled(),
    staleTime: 30 * 1000,
    retry: false,
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: MY_ORDERS_QUERY_KEY,
    queryFn: ticketService.getMyOrders,
    enabled: isBookingApiEnabled(),
    staleTime: 30 * 1000,
    retry: false,
  });
}
