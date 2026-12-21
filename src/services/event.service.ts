import { ApiError, axiosInstance } from "@/lib/axios";
import { toIsoUtc } from "@/schemas/event.schema";
import type { EventFormValues } from "@/schemas/event.schema";
import type { ApiResponse } from "@/types";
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
  async getEventById(id: string): Promise<ApiResponse<EventItem>> {
    const { data } = await axiosInstance.get<ApiResponse<EventItem>>(
      `/events/${id}`
    );
    return data;
  },

  async getCategories(): Promise<{ categories: EventCategory[]; isFallback: boolean }> {
    try {
      const { data } = await axiosInstance.get<ApiResponse<EventCategory[]>>(
        "/categories",
        { skipAuth: true }
      );
      if (Array.isArray(data.data) && data.data.length > 0) {
        return { categories: data.data, isFallback: false };
      }
      return { categories: DEFAULT_EVENT_CATEGORIES, isFallback: true };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { categories: DEFAULT_EVENT_CATEGORIES, isFallback: true };
      }
      return { categories: DEFAULT_EVENT_CATEGORIES, isFallback: true };
    }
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

  /**
   * Syncs ticket tiers via BE-09 endpoints.
   * Gracefully skips if the ticket-types route is not live on the backend yet (404).
   */
  async syncTicketTypes(
    eventId: string,
    tiers: EventFormValues["ticketTypes"]
  ): Promise<SyncResult> {
    if (!tiers.length) {
      return { synced: true };
    }

    try {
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
          await axiosInstance.patch(
            `/events/${eventId}/ticket-types/${tier.id}`,
            body
          );
        } else {
          await axiosInstance.post(`/events/${eventId}/ticket-types`, body);
        }
      }
      return { synced: true };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return {
          synced: false,
          skipped: true,
          reason: "Ticket tier API (BE-09) is not deployed yet.",
        };
      }
      throw error;
    }
  },

  /**
   * Creates optional promo code drafts via BE-11 endpoints.
   * Gracefully skips if the promos route is not live on the backend yet (404).
   */
  async createPromoCodes(
    eventId: string,
    promos: EventFormValues["promoCodes"]
  ): Promise<SyncResult> {
    if (!promos.length) {
      return { synced: true };
    }

    try {
      for (const promo of promos) {
        await axiosInstance.post(`/events/${eventId}/promos`, {
          code: promo.code.trim().toUpperCase(),
          discountType: promo.discountType,
          discountValue: Number(promo.discountValue),
          maxUses: Number(promo.maxUses),
          ...(promo.expiresAt ? { expiresAt: toIsoUtc(promo.expiresAt) } : {}),
        });
      }
      return { synced: true };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return {
          synced: false,
          skipped: true,
          reason: "Promo code API (BE-11) is not deployed yet.",
        };
      }
      throw error;
    }
  },
};
