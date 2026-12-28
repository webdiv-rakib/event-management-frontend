"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import { getCategoryStyle, softTint } from "@/lib/category-style";
import { formatBdtPrice, formatEventDate } from "@/lib/event-format";
import { cn } from "@/lib/format";
import type { EventCardData } from "@/types/public-event";

/** Decorative tinted backdrop with the category icon; also the image fallback. */
export function EventImageFallback({
  categorySlug,
  className,
  iconClassName = "h-12 w-12",
}: {
  categorySlug: string;
  className?: string;
  iconClassName?: string;
}) {
  const { icon: Icon, color } = getCategoryStyle(categorySlug);
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center overflow-hidden",
        className
      )}
      style={{ backgroundColor: softTint(color) }}
    >
      <div
        className="absolute -top-14 -right-10 h-52 w-52 rounded-full border-[28px] opacity-[0.14]"
        style={{ borderColor: color }}
      />
      <div
        className="absolute -bottom-12 -left-8 h-[120px] w-[120px] rounded-full opacity-10"
        style={{ backgroundColor: color }}
      />
      <Icon className={iconClassName} style={{ color }} strokeWidth={1.5} />
    </div>
  );
}

export function EventImage({
  imageUrl,
  alt,
  categorySlug,
  className,
  sizes,
  iconClassName,
}: {
  imageUrl: string | null;
  alt: string;
  categorySlug: string;
  className?: string;
  sizes: string;
  iconClassName?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!imageUrl || failedUrl === imageUrl) {
    return (
      <EventImageFallback
        categorySlug={categorySlug}
        className={className}
        iconClassName={iconClassName}
      />
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-(--es-track)", className)}>
      <Image
        src={imageUrl}
        alt={alt}
        fill
        sizes={sizes}
        unoptimized
        className="object-cover"
        onError={() => setFailedUrl(imageUrl)}
      />
    </div>
  );
}

export function StockBadge({ event }: { event: Pick<EventCardData, "stock" | "remaining"> }) {
  if (event.stock === "sold-out") {
    return <Badge variant="neutral">Sold out</Badge>;
  }
  if (event.stock === "few-left") {
    return <Badge variant="danger">Only {event.remaining} left</Badge>;
  }
  if (event.stock === "selling-fast") {
    return <Badge variant="warning">Selling fast</Badge>;
  }
  return null;
}

export function EventCard({ event }: { event: EventCardData }) {
  const hasStock = event.stock !== null;

  const handleMouseMove = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 10;
    const ry = (px - 0.5) * 10;
    el.style.setProperty("--es-rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--es-ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--es-gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--es-gy", `${(py * 100).toFixed(1)}%`);
  };

  const handleMouseLeave = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    el.style.removeProperty("--es-rx");
    el.style.removeProperty("--es-ry");
    el.style.removeProperty("--es-gx");
    el.style.removeProperty("--es-gy");
  };

  return (
    <Link
      href={ROUTES.EVENT_DETAIL(event.id)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="es-card es-card-3d group flex h-full flex-col overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
    >
      <div className="relative overflow-hidden">
        <div className="transition-transform duration-500 ease-out group-hover:scale-105">
          <EventImage
            imageUrl={event.imageUrl}
            alt={`${event.title} banner`}
            categorySlug={event.categorySlug}
            className="h-[150px] w-full"
            sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
          />
        </div>
        {hasStock && (
          <div className="absolute top-3 left-3">
            <StockBadge event={event} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="es-chip self-start">{event.categoryName}</span>
        <h3 className="text-[16px] leading-[1.35] font-semibold text-(--es-ink)">
          {event.title}
        </h3>
        <p className="flex items-center gap-1.5 text-[13px] text-(--es-muted)">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{formatEventDate(event.startAt)}</span>
        </p>
        <p className="flex items-center gap-1.5 text-[13px] text-(--es-muted)">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{event.venueLabel}</span>
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-(--es-border-divider) pt-3">
          <span className="text-[13px] text-(--es-muted)">
            {event.minPrice === null ? (
              "See ticket options"
            ) : event.minPrice <= 0 ? (
              <b className="text-[15px] font-bold text-(--es-ink)">Free</b>
            ) : (
              <>
                From{" "}
                <b className="text-[15px] font-bold text-(--es-ink)">
                  {formatBdtPrice(event.minPrice)}
                </b>
              </>
            )}
          </span>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-(--es-link) group-hover:text-(--es-link-hover)">
            Get tickets
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function EventCardSkeleton() {
  return (
    <div
      className="es-card flex h-full animate-pulse flex-col overflow-hidden"
      aria-hidden="true"
    >
      <div className="h-[150px] bg-(--es-track)" />
      <div className="flex flex-col gap-2.5 p-4">
        <div className="h-6 w-24 rounded-md bg-(--es-track)" />
        <div className="h-5 w-4/5 rounded bg-(--es-track)" />
        <div className="h-4 w-3/5 rounded bg-(--es-track)" />
        <div className="h-4 w-2/5 rounded bg-(--es-track)" />
        <div className="mt-2 h-8 border-t border-(--es-border-divider) pt-3" />
      </div>
    </div>
  );
}
