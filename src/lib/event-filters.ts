import type { PublicEventsParams } from "@/types/public-event";
import { EVENTS_PAGE_SIZE } from "@/services/public-event.service";

export type EventSortKey = "soonest" | "price-asc" | "price-desc" | "popular";
export type PriceType = "free" | "paid";

export const DEFAULT_SORT: EventSortKey = "soonest";

export const SORT_OPTIONS: { value: EventSortKey; label: string }[] = [
  { value: "soonest", label: "Upcoming soonest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most popular" },
];

export interface EventFilters {
  search: string;
  location: string;
  /** Category slug. */
  category: string;
  /** YYYY-MM-DD, Asia/Dhaka calendar day. */
  dateFrom: string;
  dateTo: string;
  priceType: PriceType | "";
  minPrice: number | null;
  maxPrice: number | null;
  sort: EventSortKey;
  page: number;
}

export const EMPTY_FILTERS: EventFilters = {
  search: "",
  location: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  priceType: "",
  minPrice: null,
  maxPrice: null,
  sort: DEFAULT_SORT,
  page: 1,
};

/** Fields that count as "filters" (everything except sort and page). */
export type FilterKey =
  | "search"
  | "location"
  | "category"
  | "dateFrom"
  | "dateTo"
  | "priceType"
  | "minPrice"
  | "maxPrice";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PRICE_RE = /^\d{1,7}$/;
const MAX_PAGE = 1000;

function cleanText(value: string | null, max: number): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanDate(value: string | null): string {
  if (!value || !DATE_RE.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10) === value ? value : "";
}

function cleanPrice(value: string | null): number | null {
  return value && PRICE_RE.test(value) ? Number(value) : null;
}

type ParamReader = { get(name: string): string | null };

/** Parses the query string into safe, normalised filters. Never throws. */
export function parseEventFilters(params: ParamReader): EventFilters {
  const category = (params.get("category") ?? "").toLowerCase();
  let dateFrom = cleanDate(params.get("from"));
  let dateTo = cleanDate(params.get("to"));
  if (dateFrom && dateTo && dateFrom > dateTo) {
    [dateFrom, dateTo] = [dateTo, dateFrom];
  }

  let minPrice = cleanPrice(params.get("minPrice"));
  let maxPrice = cleanPrice(params.get("maxPrice"));
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }
  const rawType = params.get("price");
  // A min/max range wins over the Free/Paid shortcut.
  const hasRange = minPrice !== null || maxPrice !== null;
  const priceType: PriceType | "" = hasRange
    ? ""
    : rawType === "free" || rawType === "paid"
      ? rawType
      : "";

  const rawSort = params.get("sort");
  const sort =
    SORT_OPTIONS.find((o) => o.value === rawSort)?.value ?? DEFAULT_SORT;

  const rawPage = params.get("page");
  const pageNum = rawPage && /^\d{1,4}$/.test(rawPage) ? Number(rawPage) : 1;

  return {
    search: cleanText(params.get("search"), 100),
    location: cleanText(params.get("location"), 80),
    category: SLUG_RE.test(category) ? category : "",
    dateFrom,
    dateTo,
    priceType,
    minPrice,
    maxPrice,
    sort,
    page: Math.min(Math.max(pageNum, 1), MAX_PAGE),
  };
}

/** Serialises filters to a query string, omitting defaults. */
export function serializeEventFilters(filters: EventFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (filters.search) p.set("search", filters.search);
  if (filters.location) p.set("location", filters.location);
  if (filters.category) p.set("category", filters.category);
  if (filters.dateFrom) p.set("from", filters.dateFrom);
  if (filters.dateTo) p.set("to", filters.dateTo);
  if (filters.minPrice !== null) p.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== null) p.set("maxPrice", String(filters.maxPrice));
  if (filters.minPrice === null && filters.maxPrice === null && filters.priceType) {
    p.set("price", filters.priceType);
  }
  if (filters.sort !== DEFAULT_SORT) p.set("sort", filters.sort);
  if (filters.page > 1) p.set("page", String(filters.page));
  return p;
}

export function hasActiveFilters(filters: EventFilters): boolean {
  return (
    Boolean(filters.search) ||
    Boolean(filters.location) ||
    Boolean(filters.category) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    Boolean(filters.priceType) ||
    filters.minPrice !== null ||
    filters.maxPrice !== null
  );
}

/** Filters held in the mobile panel (everything except search and category). */
export function countPanelFilters(filters: EventFilters): number {
  return (
    Number(Boolean(filters.location)) +
    Number(Boolean(filters.dateFrom || filters.dateTo)) +
    Number(
      Boolean(filters.priceType) ||
        filters.minPrice !== null ||
        filters.maxPrice !== null
    )
  );
}

const DHAKA_OFFSET = "+06:00";

/** Maps UI filters to GET /events query params (server-side filtering). */
export function toPublicEventsParams(filters: EventFilters): PublicEventsParams {
  const params: PublicEventsParams = {
    upcoming: true,
    page: filters.page,
    limit: EVENTS_PAGE_SIZE,
  };
  if (filters.search) params.search = filters.search;
  if (filters.location) params.location = filters.location;
  if (filters.category) params.category = filters.category;
  if (filters.dateFrom) {
    params.dateFrom = new Date(
      `${filters.dateFrom}T00:00:00.000${DHAKA_OFFSET}`
    ).toISOString();
  }
  if (filters.dateTo) {
    params.dateTo = new Date(
      `${filters.dateTo}T23:59:59.999${DHAKA_OFFSET}`
    ).toISOString();
  }
  if (filters.priceType) params.priceType = filters.priceType;
  if (filters.minPrice !== null) params.minPrice = filters.minPrice;
  if (filters.maxPrice !== null) params.maxPrice = filters.maxPrice;

  switch (filters.sort) {
    case "price-asc":
      params.sortBy = "price";
      params.sortOrder = "asc";
      break;
    case "price-desc":
      params.sortBy = "price";
      params.sortOrder = "desc";
      break;
    case "popular":
      params.sortBy = "popularity";
      params.sortOrder = "desc";
      break;
    default:
      params.sortBy = "startAt";
      params.sortOrder = "asc";
  }
  return params;
}
