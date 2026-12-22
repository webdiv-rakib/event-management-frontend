"use client";

import { useCallback } from "react";
import { MapPin } from "lucide-react";
import { DebouncedInput } from "@/components/events/DebouncedInput";
import { cn } from "@/lib/format";
import type { EventFilters } from "@/lib/event-filters";

interface EventFilterFieldsProps {
  idPrefix: string;
  filters: EventFilters;
  onChange: (patch: Partial<EventFilters>, options?: { replace?: boolean }) => void;
  layout: "inline" | "stacked";
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

const LABEL = "mb-1.5 block text-[13px] font-medium text-(--es-label)";

/** Location, date range and price controls, used inline (desktop) and in the panel (mobile). */
export function EventFilterFields({
  idPrefix,
  filters,
  onChange,
  layout,
}: EventFilterFieldsProps) {
  const stacked = layout === "stacked";

  const commitLocation = useCallback(
    (v: string) => onChange({ location: v }, { replace: true }),
    [onChange]
  );
  const commitMin = useCallback(
    (v: string) =>
      onChange({ minPrice: v === "" ? null : Number(v), priceType: "" }, { replace: true }),
    [onChange]
  );
  const commitMax = useCallback(
    (v: string) =>
      onChange({ maxPrice: v === "" ? null : Number(v), priceType: "" }, { replace: true }),
    [onChange]
  );

  const hasRange = filters.minPrice !== null || filters.maxPrice !== null;
  const priceChoice = hasRange ? "range" : filters.priceType || "any";

  const setPriceType = (value: "any" | "free" | "paid") =>
    onChange({
      priceType: value === "any" ? "" : value,
      minPrice: null,
      maxPrice: null,
    });

  return (
    <div
      className={cn(
        stacked ? "flex flex-col gap-5" : "flex flex-wrap items-end gap-x-4 gap-y-3"
      )}
    >
      <div className={stacked ? "" : "w-[200px]"}>
        <label htmlFor={`${idPrefix}-location`} className={LABEL}>
          Location
        </label>
        <DebouncedInput
          id={`${idPrefix}-location`}
          label="Location"
          value={filters.location}
          onCommit={commitLocation}
          placeholder="e.g. Dhaka"
          icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <fieldset className="min-w-0">
        <legend className={LABEL}>Date range</legend>
        <div className="flex items-center gap-2">
          <input
            id={`${idPrefix}-from`}
            type="date"
            aria-label="From date"
            value={filters.dateFrom}
            max={filters.dateTo || undefined}
            onChange={(e) => onChange({ dateFrom: e.target.value })}
            className="es-input min-w-0 flex-1 sm:w-[150px] sm:flex-none"
          />
          <span className="text-(--es-subtle)" aria-hidden="true">
            –
          </span>
          <input
            id={`${idPrefix}-to`}
            type="date"
            aria-label="To date"
            value={filters.dateTo}
            min={filters.dateFrom || undefined}
            onChange={(e) => onChange({ dateTo: e.target.value })}
            className="es-input min-w-0 flex-1 sm:w-[150px] sm:flex-none"
          />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LABEL}>Price</legend>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1" role="group" aria-label="Ticket price type">
            {(
              [
                ["any", "Any"],
                ["free", "Free"],
                ["paid", "Paid"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={priceChoice === value}
                onClick={() => setPriceType(value)}
                className={cn(
                  "es-pill border-(--es-border-control)",
                  priceChoice === value && "es-pill-active",
                  FOCUS
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <DebouncedInput
              id={`${idPrefix}-min`}
              label="Minimum price in taka"
              type="number"
              min={0}
              value={filters.minPrice === null ? "" : String(filters.minPrice)}
              onCommit={commitMin}
              placeholder="Min ৳"
              className="w-[92px]"
            />
            <span className="text-(--es-subtle)" aria-hidden="true">
              –
            </span>
            <DebouncedInput
              id={`${idPrefix}-max`}
              label="Maximum price in taka"
              type="number"
              min={0}
              value={filters.maxPrice === null ? "" : String(filters.maxPrice)}
              onCommit={commitMax}
              placeholder="Max ৳"
              className="w-[92px]"
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
