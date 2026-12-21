"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EVENT_QUERY_KEYS } from "@/hooks/useEvents";
import { organizerService } from "@/services/organizer.service";
import type {
  OrganizerAnalyticsParams,
  OrganizerAttendeesParams,
  OrganizerEventsParams,
} from "@/types/organizer";

export const ORGANIZER_QUERY_KEYS = {
  myEvents: (params: OrganizerEventsParams) =>
    ["events", "organizer", "my", params] as const,
  bookings: (eventId?: string) =>
    ["organizer", "bookings", eventId || "all"] as const,
  attendees: (params: OrganizerAttendeesParams) =>
    ["organizer", "attendees", params] as const,
  analytics: (params: OrganizerAnalyticsParams) =>
    ["organizer", "analytics", params] as const,
};

export function useMyEvents(params: OrganizerEventsParams = {}) {
  return useQuery({
    queryKey: ORGANIZER_QUERY_KEYS.myEvents(params),
    queryFn: () => organizerService.getMyEvents(params),
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizerService.deleteEvent(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: EVENT_QUERY_KEYS.all });
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.organizerMy,
      });
    },
  });
}

export function useUpdateEventStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "DRAFT" | "PUBLISHED" | "CANCELLED";
    }) => organizerService.updateEventStatus(id, status),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.detail(variables.id),
      });
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.organizerMy,
      });
    },
  });
}

export function useOrganizerBookings(eventId?: string) {
  return useQuery({
    queryKey: ORGANIZER_QUERY_KEYS.bookings(eventId),
    queryFn: () => organizerService.getBookings(eventId),
  });
}

export function useOrganizerAttendees(params: OrganizerAttendeesParams = {}) {
  return useQuery({
    queryKey: ORGANIZER_QUERY_KEYS.attendees(params),
    queryFn: () => organizerService.getAttendees(params),
  });
}

export function useOrganizerAnalytics(params: OrganizerAnalyticsParams = {}) {
  return useQuery({
    queryKey: ORGANIZER_QUERY_KEYS.analytics(params),
    queryFn: () => organizerService.getAnalytics(params),
  });
}
