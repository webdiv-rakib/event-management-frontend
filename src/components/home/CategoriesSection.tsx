"use client";

import Link from "next/link";
import { ROUTES } from "@/config/navigation";
import { useHomeCategories } from "@/hooks/usePublicEvents";
import { DEFAULT_EVENT_CATEGORIES } from "@/services/event.service";
import { getCategoryStyle, softTint } from "@/lib/category-style";

export function CategoriesSection() {
  const { data } = useHomeCategories();
  const categories = data ?? DEFAULT_EVENT_CATEGORIES;

  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="mx-auto w-full max-w-[1320px] scroll-mt-24 px-4 pt-4 pb-12 sm:px-6 lg:px-10"
    >
      <h2
        id="categories-heading"
        className="mb-5 text-2xl font-bold tracking-[-0.02em] text-(--es-ink)"
      >
        Browse by category
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((category) => {
          const { icon: Icon, color } = getCategoryStyle(category.slug);
          return (
            <li key={category.id}>
              <Link
                href={`${ROUTES.EVENTS}?category=${encodeURIComponent(category.slug)}`}
                className="es-card flex h-full items-center gap-3 p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(16,24,40,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px]"
                  style={{ backgroundColor: softTint(color), color }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[15px] font-semibold text-(--es-ink)">
                  {category.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
