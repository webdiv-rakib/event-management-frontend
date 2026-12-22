"use client";

import { cn } from "@/lib/format";
import type { EventCategory } from "@/types/event";

interface CategoryPillsProps {
  categories: EventCategory[];
  selected: string;
  onSelect: (slug: string) => void;
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

export function CategoryPills({
  categories,
  selected,
  onSelect,
}: CategoryPillsProps) {
  return (
    <div
      id="categories"
      role="group"
      aria-label="Filter by category"
      className="-mx-4 flex scroll-mt-24 gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {[{ id: "all", name: "All", slug: "" }, ...categories].map((c) => {
        const active = c.slug === selected;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(c.slug)}
            className={cn("es-pill shrink-0", active && "es-pill-active", FOCUS)}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}
