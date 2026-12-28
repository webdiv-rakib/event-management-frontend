"use client";

import { X } from "lucide-react";
import type { EventFilters, FilterKey } from "@/lib/event-filters";
import type { EventCategory } from "@/types/event";

interface Chip {
  key: string;
  label: string;
  clear: Partial<EventFilters>;
}

function prettifySlug(slug: string): string {
  return slug.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

const dateFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

function fmtDay(day: string): string {
  return dateFmt.format(new Date(`${day}T00:00:00Z`));
}

export function buildChips(
  filters: EventFilters,
  categories: EventCategory[]
): Chip[] {
  const chips: Chip[] = [];
  const reset = (...keys: FilterKey[]): Partial<EventFilters> => {
    const patch: Partial<EventFilters> = {};
    for (const key of keys) {
      if (key === "minPrice" || key === "maxPrice") patch[key] = null;
      else if (key === "priceType") patch.priceType = "";
      else patch[key] = "";
    }
    return patch;
  };

  if (filters.search) {
    chips.push({ key: "search", label: `“${filters.search}”`, clear: reset("search") });
  }
  if (filters.category) {
    const name =
      categories.find((c) => c.slug === filters.category)?.name ??
      prettifySlug(filters.category);
    chips.push({ key: "category", label: name, clear: reset("category") });
  }
  if (filters.location) {
    chips.push({ key: "location", label: filters.location, clear: reset("location") });
  }
  if (filters.dateFrom || filters.dateTo) {
    const label =
      filters.dateFrom && filters.dateTo
        ? `${fmtDay(filters.dateFrom)} – ${fmtDay(filters.dateTo)}`
        : filters.dateFrom
          ? `From ${fmtDay(filters.dateFrom)}`
          : `Until ${fmtDay(filters.dateTo)}`;
    chips.push({ key: "date", label, clear: reset("dateFrom", "dateTo") });
  }
  if (filters.priceType) {
    chips.push({
      key: "price",
      label: filters.priceType === "free" ? "Free" : "Paid",
      clear: reset("priceType"),
    });
  } else if (filters.minPrice !== null || filters.maxPrice !== null) {
    const label =
      filters.minPrice !== null && filters.maxPrice !== null
        ? `${taka(filters.minPrice)} – ${taka(filters.maxPrice)}`
        : filters.minPrice !== null
          ? `From ${taka(filters.minPrice)}`
          : `Up to ${taka(filters.maxPrice ?? 0)}`;
    chips.push({ key: "price", label, clear: reset("minPrice", "maxPrice") });
  }
  return chips;
}

interface ActiveFilterChipsProps {
  chips: Chip[];
  onRemove: (clear: Partial<EventFilters>) => void;
  onClearAll: () => void;
}

export function ActiveFilterChips({
  chips,
  onRemove,
  onClearAll,
}: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;
  return (
    <ul
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2"
    >
      {chips.map((chip) => (
        <li key={chip.key}>
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-(--es-rose-border) bg-(--es-rose-soft) pr-1 pl-3 text-[13px] font-medium text-(--es-danger-text)">
            {chip.label}
            <button
              type="button"
              onClick={() => onRemove(chip.clear)}
              aria-label={`Remove filter: ${chip.label}`}
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-(--es-surface)/60 focus-visible:outline-2 focus-visible:outline-(--es-primary)"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={onClearAll}
          className="rounded-md px-1 text-[13px] font-semibold text-(--es-link) hover:text-(--es-link-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
        >
          Clear filters
        </button>
      </li>
    </ul>
  );
}
