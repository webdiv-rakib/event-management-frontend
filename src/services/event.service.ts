import { ApiError, axiosInstance } from "@/lib/axios";
import { toIsoUtc } from "@/schemas/event.schema";
import type { EventFormValues } from "@/schemas/event.schema";
import { API_MAX_LIMIT } from "@/lib/fetch-pages";
import { toNumber } from "@/lib/event-normalize";
import type { ApiResponse } from "@/types";
import type { ApiEvent } from "@/types/public-event";
import type {
  CreateEventPayload,
  EventCategory,
  EventItem,
  UpdateEventPayload,
} from "@/types/event";

export const DEFAULT_EVENT_CATEGORIES: EventCategory[] = [
  { id: "11111111-1111-4111-8111-111111111101", name: "Conferences", slug: "conferences" },
  { id: "11111111-1111-4111-8111-111111111102", name: "Concerts", slug: "concerts" },
  { id: "11111111-1111-4111-8111-111111111103", name: "Workshops", slug: "workshops" },
  { id: "11111111-1111-4111-8111-111111111104", name: "Hackathons", slug: "hackathons" },
  { id: "11111111-1111-4111-8111-111111111105", name: "Festivals", slug: "festivals" },
  { id: "11111111-1111-4111-8111-111111111106", name: "Networking", slug: "networking" },
  { id: "11111111-1111-4111-8111-111111111107", name: "Comedy", slug: "comedy" },
  { id: "11111111-1111-4111-8111-111111111108", name: "Sports", slug: "sports" },
];

export interface SyncResult {
  synced: boolean;
  skipped?: boolean;
  reason?: string;
}

export const eventService = {
  /**
   * Loads an event for the edit form. The API has no owner endpoint yet, only the
   * public one, so drafts and events waiting for approval cannot be opened.
   */
  async getEventById(id: string): Promise<ApiResponse<EventItem>> {
    try {
      const { data } = await axiosInstance.get<ApiResponse<ApiEvent>>(`/events/${id}`);
      const { withTierLimits } = await import("@/services/public-event.service");
      const event = await withTierLimits(data.data);
      return {
        ...data,
        data: {
          ...event,
          categoryId: event.categoryId ?? event.category?.id ?? "",
          ticketTypes: (event.ticketTypes ?? []).map((tier) => ({
            ...tier,
            price: toNumber(tier.price) ?? 0,
            totalQuantity: toNumber(tier.totalQuantity) ?? 0,
            soldQuantity: toNumber(tier.soldQuantity) ?? 0,
            reservedQuantity: toNumber(tier.reservedQuantity) ?? 0,
            minPerBooking: toNumber(tier.minPerBooking) ?? 1,
            maxPerBooking: toNumber(tier.maxPerBooking) ?? 10,
          })),
        },
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        throw new ApiError(
          404,
          "Only published events can be opened for editing right now."
        );
      }
      throw error;
    }
  },

  /**
   * GET /categories is not in the backend yet. Until it is, the real categories
   * are read from the published events, and the defaults are the last resort.
   */
  async getCategories(): Promise<{ categories: EventCategory[]; isFallback: boolean }> {
    try {
      const { data } = await axiosInstance.get<ApiResponse<EventCategory[]>>(
        "/categories",
        { skipAuth: true }
      );
      if (Array.isArray(data.data) && data.data.length > 0) {
        return { categories: data.data, isFallback: false };
      }
    } catch {
      // Not available: use the next source.
    }
    try {
      const { data } = await axiosInstance.get<ApiResponse<ApiEvent[]>>("/events", {
        params: { limit: API_MAX_LIMIT },
        skipAuth: true,
      });
      const found = new Map<string, EventCategory>();
      for (const { category } of data.data ?? []) {
        if (category) found.set(category.id, category);
      }
      if (found.size > 0) {
        const categories = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
        return { categories, isFallback: false };
      }
    } catch {
      // Not available: use the defaults.
    }
    return { categories: DEFAULT_EVENT_CATEGORIES, isFallback: true };
  },

  async createEvent(
    payload: CreateEventPayload
  ): Promise<ApiResponse<EventItem>> {
    const { data } = await axiosInstance.post<ApiResponse<EventItem>>(
      "/events",
      payload
    );
    return data;
  },

  async updateEvent(
    id: string,
    payload: UpdateEventPayload
  ): Promise<ApiResponse<EventItem>> {
    const { data } = await axiosInstance.patch<ApiResponse<EventItem>>(
      `/events/${id}`,
      payload
    );
    return data;
  },

  /** Creates new ticket tiers and updates existing ones. */
  async syncTicketTypes(
    eventId: string,
    tiers: EventFormValues["ticketTypes"]
  ): Promise<void> {
    for (const tier of tiers) {
      const body = {
        name: tier.name.trim(),
        ...(tier.description?.trim()
          ? { description: tier.description.trim() }
          : {}),
        price: Number(tier.price),
        totalQuantity: Number(tier.totalQuantity),
        minPerBooking: Number(tier.minPerBooking),
        maxPerBooking: Number(tier.maxPerBooking),
        ...(tier.saleStartsAt ? { saleStartsAt: toIsoUtc(tier.saleStartsAt) } : {}),
        ...(tier.saleEndsAt ? { saleEndsAt: toIsoUtc(tier.saleEndsAt) } : {}),
        status: tier.status,
      };
      if (tier.id) {
        await axiosInstance.patch(`/ticket-types/${tier.id}`, body);
      } else {
        await axiosInstance.post("/ticket-types", { eventId, ...body });
      }
    }
  },

  /**
   * Creates the promo codes added in the event form. Promo codes belong to an
   * organization, so they are skipped for an event that has none.
   */
  async createPromoCodes(
    event: Pick<EventItem, "id" | "organization">,
    promos: EventFormValues["promoCodes"]
  ): Promise<SyncResult> {
    if (!promos.length) return { synced: true };
    const organizationId = event.organization?.id;
    if (!organizationId) {
      return {
        synced: false,
        skipped: true,
        reason: "Promo codes were not saved: they need an organization.",
      };
    }
    for (const promo of promos) {
      await axiosInstance.post("/promo-codes", {
        organizationId,
        eventId: event.id,
        code: promo.code.trim().toUpperCase(),
        discountType: promo.discountType,
        discountValue: Number(promo.discountValue),
        usageLimit: Number(promo.maxUses),
        ...(promo.expiresAt ? { expiresAt: toIsoUtc(promo.expiresAt) } : {}),
      });
    }
    return { synced: true };
  },
};
