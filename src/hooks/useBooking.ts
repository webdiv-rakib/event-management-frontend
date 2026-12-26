"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { bookingService } from "@/services/booking.service";
import type {
  Booking,
  CreateBookingInput,
  ValidatePromoInput,
} from "@/types/booking";

export const BOOKING_QUERY_KEY = (id: string) => ["booking", id] as const;

export function useBooking(id: string | null) {
  return useQuery({
    queryKey: BOOKING_QUERY_KEY(id ?? ""),
    queryFn: () => bookingService.getBooking(id as string),
    enabled: Boolean(id),
    // Always re-check when the tab wakes: the status may have changed meanwhile.
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookingInput) => bookingService.createBooking(input),
    onSuccess: (booking) => {
      queryClient.setQueryData(BOOKING_QUERY_KEY(booking.id), booking);
    },
  });
}

/** Promo price preview before a booking exists (server computes the discount). */
export function usePromoPreview(params: {
  code: string | null;
  eventId: string;
  items: { ticketTypeId: string; quantity: number }[];
}) {
  const { code, eventId, items } = params;
  return useQuery({
    queryKey: ["promo-preview", eventId, code, items] as const,
    queryFn: () => bookingService.validatePromo({ code: code as string, eventId, items }),
    enabled: Boolean(code) && items.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
  });
}

export function useApplyBookingPromo(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<ValidatePromoInput, "bookingId">) =>
      bookingService.validatePromo({ ...input, bookingId }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: BOOKING_QUERY_KEY(bookingId) }),
  });
}

export function useRemoveBookingPromo(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => bookingService.removePromo(bookingId),
    onSuccess: (booking: Booking) => {
      queryClient.setQueryData(BOOKING_QUERY_KEY(bookingId), booking);
    },
  });
}

export function useCancelBooking(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => bookingService.cancelBooking(bookingId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: BOOKING_QUERY_KEY(bookingId) }),
  });
}

export function useInitiatePayment() {
  return useMutation({
    mutationFn: (bookingId: string) => bookingService.initiatePayment(bookingId),
  });
}
