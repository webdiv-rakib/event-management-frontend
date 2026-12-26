export type EventFormat = "IN_PERSON" | "ONLINE" | "HYBRID";

export type EventVisibility = "PUBLIC" | "PRIVATE" | "UNLISTED";

export type EventStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "PUBLISHED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

export type TicketTypeStatus = "ACTIVE" | "INACTIVE";

export type PromoDiscountType = "PERCENTAGE" | "FIXED";

export interface EventCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface TicketTypeItem {
  id?: string;
  eventId?: string;
  name: string;
  description?: string | null;
  price: number;
  totalQuantity: number;
  soldQuantity?: number;
  reservedQuantity?: number;
  saleStartsAt?: string | null;
  saleEndsAt?: string | null;
  minPerBooking: number;
  maxPerBooking: number;
  status: TicketTypeStatus;
}

export interface EventPromoInput {
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  maxUses: number;
  expiresAt?: string | null;
}

export interface EventItem {
  id: string;
  organizerId?: string;
  organizationId?: string | null;
  organization?: { id?: string; name: string } | null;
  categoryId: string;
  category?: EventCategory;
  title: string;
  slug?: string;
  shortDescription?: string | null;
  description?: string | null;
  bannerUrl?: string | null;
  format: EventFormat;
  visibility: EventVisibility;
  venueName?: string | null;
  address?: string | null;
  city?: string | null;
  country: string;
  onlineUrl?: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  status: EventStatus;
  capacity?: number | null;
  ticketTypes?: TicketTypeItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEventPayload {
  title: string;
  shortDescription?: string;
  description?: string;
  categoryId: string;
  organizationId?: string;
  format: EventFormat;
  visibility: EventVisibility;
  venueName?: string;
  address?: string;
  city?: string;
  country: string;
  onlineUrl?: string;
  startAt: string;
  endAt: string;
  timezone: string;
  bannerUrl?: string;
  capacity?: number;
  status: "DRAFT" | "PUBLISHED";
}

export type UpdateEventPayload = Partial<
  Omit<CreateEventPayload, "status"> & {
    status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  }
>;
