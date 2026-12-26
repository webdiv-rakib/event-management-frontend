import { ApiError, axiosInstance } from "@/lib/axios";
import { normalizeEvent } from "@/lib/event-normalize";
import { eventsSource } from "@/lib/data-mode";
import { API_MAX_LIMIT, fetchAllPages } from "@/lib/fetch-pages";
import { DEFAULT_EVENT_CATEGORIES, eventService } from "@/services/event.service";
import type { ApiResponse } from "@/types";
import type { EventCategory, EventItem } from "@/types/event";
import type {
  ApiEvent,
  ApiTicketType,
  EventDetailResult,
  PublicEventsPage,
  PublicEventsParams,
} from "@/types/public-event";

export const EVENTS_PAGE_SIZE = 12;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SORTS: Record<string, string> = {
  "price:asc": "price_asc",
  "price:desc": "price_desc",
  "popularity:desc": "popular",
};

/** GET /events rejects unknown keys, so only the names it knows are sent. */
function toApiQuery(params: PublicEventsParams) {
  const query = {
    // `search` also matches venue, address and city.
    search: params.search || params.location,
    category: params.category,
    from: params.dateFrom,
    to: params.dateTo,
    type: params.priceType,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    sort: SORTS[`${params.sortBy}:${params.sortOrder}`] ?? "date",
  };
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== "")
  );
}

function matchesLocation(event: EventItem, location: string): boolean {
  const needle = location.toLowerCase();
  return [event.city, event.venueName, event.address].some((text) =>
    text?.toLowerCase().includes(needle)
  );
}

type TierLimits = Pick<ApiTicketType, "id" | "minPerBooking" | "maxPerBooking">;

/** The event response has no per-booking limits, so they come from the ticket type list. */
export async function withTierLimits(event: ApiEvent): Promise<ApiEvent> {
  if (!event.ticketTypes?.length) return event;
  const { data } = await axiosInstance.get<ApiResponse<TierLimits[]>>(
    `/ticket-types/events/${event.id}`,
    { params: { limit: API_MAX_LIMIT }, skipAuth: true }
  );
  const limits = new Map((data.data ?? []).map((tier) => [tier.id, tier]));
  return {
    ...event,
    ticketTypes: event.ticketTypes.map((tier) => ({
      ...tier,
      minPerBooking: limits.get(tier.id)?.minPerBooking ?? tier.minPerBooking,
      maxPerBooking: limits.get(tier.id)?.maxPerBooking ?? tier.maxPerBooking,
    })),
  };
}

/** Public event pages: GET /events and GET /events/:id (published, public events only). */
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

    const query = toApiQuery(params);

    // The API has one text filter. With both a keyword and a location, the
    // keyword is searched there and the location is matched here.
    if (params.search && params.location) {
      const location = params.location;
      const rows = await fetchAllPages(async (p, size) => {
        const res = await axiosInstance.get<ApiResponse<ApiEvent[]>>("/events", {
          params: { ...query, page: p, limit: size },
          skipAuth: true,
        });
        return { rows: res.data.data ?? [], meta: res.data.meta };
      });
      const matches = rows.map(normalizeEvent).filter((e) => matchesLocation(e, location));
      return {
        events: matches.slice((page - 1) * limit, page * limit),
        meta: {
          page,
          limit,
          total: matches.length,
          totalPages: Math.ceil(matches.length / limit),
        },
      };
    }

    const { data } = await axiosInstance.get<ApiResponse<ApiEvent[]>>(
      "/events",
      { params: { ...query, page, limit }, skipAuth: true }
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

  /** GET /events/:id. A 404 rejects with ApiError(404). */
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
    return { available: true, event: normalizeEvent(await withTierLimits(data.data)) };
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
