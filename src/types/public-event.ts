import type { EventItem } from "@/types/event";

/**
 * Query parameters for the public event listing (`GET /events`).
 * Names are an assumption until the backend event API (BE) is merged.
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
  sortBy?: "startAt" | "createdAt" | "title";
  sortOrder?: "asc" | "desc";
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

export type { EventItem };
