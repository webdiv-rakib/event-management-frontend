import { axiosInstance } from "@/lib/axios";
import { DEFAULT_EVENT_CATEGORIES, eventService } from "@/services/event.service";
import type { ApiResponse } from "@/types";
import type { EventCategory, EventItem } from "@/types/event";
import type { PublicEventsParams } from "@/types/public-event";

/**
 * Single switch for public event/category data on Home (and FE-09 later).
 * Until the backend event API is integrated, nothing here touches the network.
 */
function isEventsApiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_EVENTS_API_ENABLED === "true";
}

/**
 * Assumed endpoint: GET /events with PublicEventsParams as the query string.
 * Assumed response: ApiResponse<EventItem[]> with PUBLISHED, PUBLIC events only.
 */
export const publicEventService = {
  async listEvents(params: PublicEventsParams = {}): Promise<EventItem[]> {
    if (!isEventsApiEnabled()) return [];

    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );
    const { data } = await axiosInstance.get<ApiResponse<EventItem[]>>(
      "/events",
      { params: cleanParams, skipAuth: true }
    );
    return Array.isArray(data.data) ? data.data : [];
  },

  /** Categories for Home: static defaults, no request, while the API is off. */
  async listCategories(): Promise<EventCategory[]> {
    if (!isEventsApiEnabled()) return DEFAULT_EVENT_CATEGORIES;
    const { categories } = await eventService.getCategories();
    return categories;
  },
};
