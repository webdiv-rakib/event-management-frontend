import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/format";

type PaginationProps =
  | {
      page: number;
      totalPages: number;
      hrefForPage: (page: number) => string;
      onPageChange?: never;
    }
  | {
      page: number;
      totalPages: number;
      onPageChange: (page: number) => void;
      hrefForPage?: never;
    };

type Item = number | "gap-start" | "gap-end";

function getItems(page: number, total: number): Item[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: Item[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) items.push("gap-start");
  for (let i = start; i <= end; i++) items.push(i);
  if (end < total - 1) items.push("gap-end");
  items.push(total);
  return items;
}

const BASE =
  "flex h-9 min-w-9 items-center justify-center rounded-[10px] border px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

export function Pagination(props: PaginationProps) {
  const { page, totalPages } = props;
  if (totalPages <= 1) return null;

  const renderControl = (
    targetPage: number,
    label: string,
    className: string,
    content: React.ReactNode,
    isCurrent = false
  ) => {
    if (props.hrefForPage) {
      return (
        <Link
          href={props.hrefForPage(targetPage)}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          className={className}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => props.onPageChange(targetPage)}
        aria-label={label}
        aria-current={isCurrent ? "page" : undefined}
        className={className}
      >
        {content}
      </button>
    );
  };

  return (
    <nav aria-label="Pagination" className="mt-8 flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          {page > 1 ? (
            renderControl(
              page - 1,
              "Previous page",
              cn(BASE, "border-(--es-border-btn) bg-(--es-surface) hover:bg-(--es-surface-subtle)"),
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )
          ) : (
            <span aria-hidden="true" className={cn(BASE, "border-(--es-border) text-(--es-subtle) opacity-60")}>
              <ChevronLeft className="h-4 w-4" />
            </span>
          )}
        </li>
        {getItems(page, totalPages).map((item) =>
          typeof item === "string" ? (
            <li key={item} aria-hidden="true" className="px-1 text-(--es-subtle)">
              …
            </li>
          ) : (
            <li key={item}>
              {renderControl(
                item,
                `Page ${item}`,
                cn(
                  BASE,
                  item === page
                    ? "border-(--es-primary) bg-(--es-primary) text-white"
                    : "border-(--es-border-btn) bg-(--es-surface) text-(--es-ink) hover:bg-(--es-surface-subtle)"
                ),
                item,
                item === page
              )}
            </li>
          )
        )}
        <li>
          {page < totalPages ? (
            renderControl(
              page + 1,
              "Next page",
              cn(BASE, "border-(--es-border-btn) bg-(--es-surface) hover:bg-(--es-surface-subtle)"),
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )
          ) : (
            <span aria-hidden="true" className={cn(BASE, "border-(--es-border) text-(--es-subtle) opacity-60")}>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
