import { ApiError, axiosInstance } from "@/lib/axios";
import { normalizeEvent } from "@/lib/event-normalize";
import { eventsSource } from "@/lib/data-mode";
import { DEFAULT_EVENT_CATEGORIES, eventService } from "@/services/event.service";
import type { ApiResponse } from "@/types";
import type { EventCategory, EventItem } from "@/types/event";
import type {
  ApiEvent,
  EventDetailResult,
  PublicEventsPage,
  PublicEventsParams,
} from "@/types/public-event";

export const EVENTS_PAGE_SIZE = 12;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


/**
 * Assumed endpoint: GET /events with PublicEventsParams as the query string.
 * Assumed response: ApiResponse<EventItem[]> with a PaginationMeta in `meta`,
 * PUBLISHED and PUBLIC events only. Filtering, sorting and paging are server-side.
 */
export const publicEventService = {
  async listEventsPage(params: PublicEventsParams = {}): Promise<PublicEventsPage> {
    const limit = params.limit ?? EVENTS_PAGE_SIZE;
    const page = params.page ?? 1;

    const source = eventsSource();
    if (source === "off") {
      return { events: [], meta: { page, limit, total: 0, totalPages: 0 } };
    }
    if (source === "demo") {
      const demo = await import("@/demo/api");
      const result = demo.listEvents({ ...params, limit, page });
      return { events: result.data.map(normalizeEvent), meta: result.meta };
    }

    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );
    const { data } = await axiosInstance.get<ApiResponse<ApiEvent[]>>(
      "/events",
      { params: cleanParams, skipAuth: true }
    );
    const events: EventItem[] = Array.isArray(data.data)
      ? data.data.map(normalizeEvent)
      : [];
    return {
      events,
      meta: data.meta ?? {
        page,
        limit,
        total: events.length,
        totalPages: events.length > 0 ? 1 : 0,
      },
    };
  },

  /**
   * Assumed endpoint: GET /events/:id (public, :id is a UUID) returning
   * ApiResponse<ApiEvent>. A 404 rejects with ApiError(404).
   */
  async getEventDetail(id: string): Promise<EventDetailResult> {
    const source = eventsSource();
    if (source === "off") return { available: false };
    if (!UUID_RE.test(id)) throw new ApiError(404, "Event not found");
    if (source === "demo") {
      const raw = (await import("@/demo/api")).getEvent(id);
      if (!raw) throw new ApiError(404, "Event not found");
      return { available: true, event: normalizeEvent(raw) };
    }

    const { data } = await axiosInstance.get<ApiResponse<ApiEvent>>(
      `/events/${id}`,
      { skipAuth: true }
    );
    if (!data.data) throw new ApiError(404, "Event not found");
    return { available: true, event: normalizeEvent(data.data) };
  },

  async listEvents(params: PublicEventsParams = {}): Promise<EventItem[]> {
    return (await publicEventService.listEventsPage(params)).events;
  },

  /** Categories: static defaults, no request, while the API is off. */
  async listCategories(): Promise<EventCategory[]> {
    if (eventsSource() !== "api") return DEFAULT_EVENT_CATEGORIES;
    const { categories } = await eventService.getCategories();
    return categories;
  },
};
