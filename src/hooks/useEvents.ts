"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { eventService } from "@/services/event.service";
import type { CreateEventPayload, UpdateEventPayload } from "@/types/event";

export const EVENT_QUERY_KEYS = {
  all: ["events"] as const,
  detail: (id: string) => ["events", "detail", id] as const,
  categories: ["events", "categories"] as const,
  organizerMy: ["events", "organizer", "my"] as const,
};

export function useEventById(id: string) {
  return useQuery({
    queryKey: EVENT_QUERY_KEYS.detail(id),
    queryFn: () => eventService.getEventById(id),
    enabled: Boolean(id),
  });
}

export function useEventCategories() {
  return useQuery({
    queryKey: EVENT_QUERY_KEYS.categories,
    queryFn: () => eventService.getCategories(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEventPayload) =>
      eventService.createEvent(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: EVENT_QUERY_KEYS.all });
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.organizerMy,
      });
    },
  });
}

export function useUpdateEventMutation(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateEventPayload) =>
      eventService.updateEvent(eventId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.detail(eventId),
      });
      void queryClient.invalidateQueries({
        queryKey: EVENT_QUERY_KEYS.organizerMy,
      });
    },
  });
}
