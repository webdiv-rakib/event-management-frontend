import type { PromoDiscountType } from "@/types/event";

export type { PromoDiscountType };

/** One organizer promo code row (BE-11). */
export interface OrganizerPromo {
  id: string;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  maxUses: number;
  usedCount?: number | null;
  expiresAt?: string | null;
  isActive?: boolean | null;
  eventId?: string | null;
  event?: { id?: string; title?: string | null } | null;
  createdAt?: string | null;
}

export interface OrganizerPromoListResult {
  items: OrganizerPromo[];
  /** True when the BE-11 endpoint returned 404 (route not landed yet). */
  endpointPending: boolean;
}

export interface PromoUpsertInput {
  eventId: string;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  maxUses: number;
  expiresAt?: string | null;
  isActive?: boolean;
}
