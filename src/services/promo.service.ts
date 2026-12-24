import { ApiError, axiosInstance } from "@/lib/axios";
import type { ApiResponse } from "@/types";
import type {
  OrganizerPromo,
  OrganizerPromoListResult,
  PromoUpsertInput,
} from "@/types/promo";

function toIsoUtc(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function promoBody(input: PromoUpsertInput) {
  return {
    code: input.code.trim().toUpperCase(),
    discountType: input.discountType,
    discountValue: Number(input.discountValue),
    maxUses: Number(input.maxUses),
    ...(input.expiresAt ? { expiresAt: toIsoUtc(input.expiresAt) } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };
}

export const promoService = {
  /**
   * Organizer promo list (BE-11), optionally scoped to one event.
   * 404 → endpointPending, mirroring organizer bookings/attendees.
   */
  async getPromos(
    eventId?: string,
  ): Promise<OrganizerPromoListResult> {
    try {
      const { data } = await axiosInstance.get<ApiResponse<OrganizerPromo[]>>(
        "/organizer/promos",
        { params: eventId ? { eventId } : undefined },
      );
      return {
        items: Array.isArray(data.data) ? data.data : [],
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Create — same event-scoped BE-11 route the event wizard already uses. */
  async createPromo(input: PromoUpsertInput): Promise<ApiResponse<OrganizerPromo>> {
    const { data } = await axiosInstance.post<ApiResponse<OrganizerPromo>>(
      `/events/${input.eventId}/promos`,
      promoBody(input),
    );
    return data;
  },

  /** Edit (full payload) or toggle (partial `{ isActive }`). */
  async updatePromo(
    eventId: string,
    id: string,
    input: Partial<PromoUpsertInput>,
  ): Promise<ApiResponse<OrganizerPromo>> {
    const { data } = await axiosInstance.patch<ApiResponse<OrganizerPromo>>(
      `/events/${eventId}/promos/${id}`,
      {
        ...(input.code !== undefined
          ? { code: input.code.trim().toUpperCase() }
          : {}),
        ...(input.discountType !== undefined
          ? { discountType: input.discountType }
          : {}),
        ...(input.discountValue !== undefined
          ? { discountValue: Number(input.discountValue) }
          : {}),
        ...(input.maxUses !== undefined
          ? { maxUses: Number(input.maxUses) }
          : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? toIsoUtc(input.expiresAt) : null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    );
    return data;
  },

  async deletePromo(eventId: string, id: string): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.delete<ApiResponse<null>>(
      `/events/${eventId}/promos/${id}`,
    );
    return data;
  },
};
