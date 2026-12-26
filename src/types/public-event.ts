import type { PaginationMeta } from "@/types";
import type { EventItem, TicketTypeItem } from "@/types/event";

/**
 * Query parameters for the public event listing (`GET /events`).
 * These are the UI names; public-event.service.ts maps them to the API names.
 */
export interface PublicEventsParams {
  page?: number;
  limit?: number;
  /** Free-text keyword (title, artist, organizer). */
  search?: string;
  /** City / location text. */
  location?: string;
  /** Category slug, e.g. "concerts". */
  category?: string;
  featured?: boolean;
  /** Only events that have not started yet. */
  upcoming?: boolean;
  /** Start of the date range, ISO instant (inclusive). */
  dateFrom?: string;
  /** End of the date range, ISO instant (inclusive). */
  dateTo?: string;
  /** "free" = all tickets free, "paid" = has a paid ticket. */
  priceType?: "free" | "paid";
  /** Lowest ticket price range in BDT. */
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "startAt" | "createdAt" | "title" | "price" | "popularity";
  sortOrder?: "asc" | "desc";
}

export interface PublicEventsPage {
  events: EventItem[];
  meta: PaginationMeta;
}

export type StockLevel = "sold-out" | "few-left" | "selling-fast" | null;

/** Display-ready data for EventCard, derived from an EventItem. */
export interface EventCardData {
  id: string;
  title: string;
  imageUrl: string | null;
  categoryName: string;
  categorySlug: string;
  startAt: string;
  venueLabel: string;
  /** Lowest ticket price in BDT. null when ticket info is unavailable. */
  minPrice: number | null;
  stock: StockLevel;
  remaining: number | null;
  sold: number | null;
  total: number | null;
}

/** Ticket tier as returned by the API: numbers may arrive as strings. */
export interface ApiTicketType
  extends Omit<
    TicketTypeItem,
    | "price"
    | "totalQuantity"
    | "soldQuantity"
    | "reservedQuantity"
    | "minPerBooking"
    | "maxPerBooking"
  > {
  price: number | string | null;
  totalQuantity: number | string | null;
  soldQuantity?: number | string | null;
  reservedQuantity?: number | string | null;
  availableQuantity?: number | string | null;
  minPerBooking?: number | string | null;
  maxPerBooking?: number | string | null;
}

export interface ApiEvent extends Omit<EventItem, "ticketTypes"> {
  ticketTypes?: ApiTicketType[];
  organization?: EventOrganization | null;
  organizer?: EventOrganizer | null;
}

export interface EventOrganization {
  id?: string;
  name: string;
  logoUrl?: string | null;
}

export interface EventOrganizer {
  id?: string;
  name: string;
}

/** Ticket tier after normalisation: every number is a real number. */
export interface NormalizedTicketType extends TicketTypeItem {
  id: string;
  soldQuantity: number;
  reservedQuantity: number;
  /** Tickets that can still be bought right now. */
  availableQuantity: number;
}

/** Event after normalisation (list and detail share this shape). */
export interface NormalizedEvent
  extends Omit<EventItem, "ticketTypes"> {
  ticketTypes: NormalizedTicketType[];
  organization?: EventOrganization | null;
  organizer?: EventOrganizer | null;
}

export type { EventItem };

/** Result of GET /events/:id. `available: false` while the events API is off. */
export type EventDetailResult =
  | { available: false }
  | { available: true; event: NormalizedEvent };
