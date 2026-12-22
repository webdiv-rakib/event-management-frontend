import { Star } from "lucide-react";
import { cn } from "@/lib/format";

/** Read-only stars. Screen readers get the number, the icons are decoration. */
export function Stars({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
  const rounded = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      <span className="sr-only">{`${value.toFixed(1).replace(/\.0$/, "")} out of 5 stars`}</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          width={size}
          height={size}
          className={n <= rounded ? "fill-(--es-amber-bar) text-(--es-amber-bar)" : "text-(--es-border-btn)"}
        />
      ))}
    </span>
  );
}
