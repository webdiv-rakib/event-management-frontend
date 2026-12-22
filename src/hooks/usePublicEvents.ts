"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { publicEventService } from "@/services/public-event.service";
import type { PublicEventsParams } from "@/types/public-event";

export const FEATURED_EVENTS_PARAMS: PublicEventsParams = {
  featured: true,
  upcoming: true,
  sortBy: "startAt",
  sortOrder: "asc",
  limit: 4,
};

export const UPCOMING_EVENTS_PARAMS: PublicEventsParams = {
  upcoming: true,
  sortBy: "startAt",
  sortOrder: "asc",
  limit: 8,
};

export const PUBLIC_EVENT_QUERY_KEYS = {
  list: (params: PublicEventsParams) =>
    ["events", "public", "list", params] as const,
};

export function usePublicEvents(params: PublicEventsParams) {
  return useQuery({
    queryKey: PUBLIC_EVENT_QUERY_KEYS.list(params),
    queryFn: () => publicEventService.listEvents(params),
  });
}

/** Paginated listing for /events. Keeps the previous page visible while loading. */
export function useEventsPage(params: PublicEventsParams) {
  return useQuery({
    queryKey: ["events", "public", "page", params] as const,
    queryFn: () => publicEventService.listEventsPage(params),
    placeholderData: keepPreviousData,
  });
}

export const useFeaturedEvents = () => usePublicEvents(FEATURED_EVENTS_PARAMS);
export const useUpcomingEvents = () => usePublicEvents(UPCOMING_EVENTS_PARAMS);

export function useHomeCategories() {
  return useQuery({
    queryKey: ["events", "public", "categories"] as const,
    queryFn: () => publicEventService.listCategories(),
    staleTime: 10 * 60 * 1000,
  });
}
