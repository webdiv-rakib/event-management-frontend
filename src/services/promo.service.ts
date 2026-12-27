import { ApiError, axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import { fetchAllPages, mapInBatches } from "@/lib/fetch-pages";
import type { ApiResponse, PaginationMeta } from "@/types";
import type { EventItem, PromoDiscountType } from "@/types/event";
import type {
  OrganizerPromo,
  OrganizerPromoListResult,
  PromoUpsertInput,
} from "@/types/promo";

interface ApiPromo {
  id: string;
  eventId: string | null;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number | string;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  status: "ACTIVE" | "INACTIVE" | "EXPIRED";
  createdAt: string;
}

function toIsoUtc(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function normalizePromo(raw: ApiPromo, titles?: Map<string, string>): OrganizerPromo {
  return {
    id: raw.id,
    code: raw.code,
    discountType: raw.discountType,
    discountValue: toNumber(raw.discountValue) ?? 0,
    maxUses: raw.usageLimit ?? 0,
    usedCount: raw.usedCount,
    expiresAt: raw.expiresAt,
    isActive: raw.status === "ACTIVE",
    eventId: raw.eventId,
    event: raw.eventId
      ? { id: raw.eventId, title: titles?.get(raw.eventId) ?? null }
      : null,
    createdAt: raw.createdAt,
  };
}

async function loadMyEvents(): Promise<EventItem[]> {
  return fetchAllPages(async (page, limit) => {
    const { data } = await axiosInstance.get<ApiResponse<EventItem[]>>("/events/my", {
      params: { page, limit },
    });
    return { rows: data.data ?? [], meta: data.meta };
  });
}

/**
 * Promo codes belong to an organization in the API, while this UI works per
 * event. The organization is read from the event.
 */
export const promoService = {
  async getPromos(eventId?: string): Promise<OrganizerPromoListResult> {
    const events = await loadMyEvents();
    const titles = new Map(events.map((event) => [event.id, event.title]));
    const organizationIds = [
      ...new Set(events.flatMap((event) => event.organization?.id ?? [])),
    ];
    const lists = await mapInBatches(organizationIds, (organizationId) =>
      fetchAllPages(async (page, limit) => {
        const { data } = await axiosInstance.get<
          ApiResponse<{ promoCodes: ApiPromo[]; pagination: PaginationMeta }>
        >("/promo-codes", { params: { organizationId, page, limit } });
        return { rows: data.data.promoCodes, meta: data.data.pagination };
      })
    );
    return {
      items: lists
        .flat()
        .filter((promo) => !eventId || promo.eventId === eventId)
        .map((promo) => normalizePromo(promo, titles)),
      endpointPending: false,
    };
  },

  async createPromo(input: PromoUpsertInput): Promise<ApiResponse<OrganizerPromo>> {
    const event = (await loadMyEvents()).find((item) => item.id === input.eventId);
    const organizationId = event?.organization?.id;
    if (!organizationId) {
      throw new ApiError(
        400,
        "This event has no organization, so it cannot have promo codes yet."
      );
    }
    const { data } = await axiosInstance.post<ApiResponse<ApiPromo>>("/promo-codes", {
      organizationId,
      eventId: input.eventId,
      code: input.code.trim().toUpperCase(),
      discountType: input.discountType,
      discountValue: Number(input.discountValue),
      usageLimit: Number(input.maxUses),
      ...(input.expiresAt ? { expiresAt: toIsoUtc(input.expiresAt) } : {}),
    });
    return { ...data, data: normalizePromo(data.data) };
  },

  /** Edit or toggle. The API cannot change the code or the discount type. */
  async updatePromo(
    id: string,
    input: Partial<PromoUpsertInput>
  ): Promise<ApiResponse<OrganizerPromo>> {
    const { data } = await axiosInstance.patch<ApiResponse<ApiPromo>>(
      `/promo-codes/${id}`,
      {
        ...(input.discountValue !== undefined
          ? { discountValue: Number(input.discountValue) }
          : {}),
        ...(input.maxUses !== undefined ? { usageLimit: Number(input.maxUses) } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? toIsoUtc(input.expiresAt) : null }
          : {}),
        ...(input.isActive !== undefined
          ? { status: input.isActive ? "ACTIVE" : "INACTIVE" }
          : {}),
      }
    );
    return { ...data, data: normalizePromo(data.data) };
  },
};
