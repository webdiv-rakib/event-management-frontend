import { cn } from "@/lib/format";

export type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  pulseDot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-(--es-success-bg) text-(--es-success-text)",
  warning: "bg-(--es-warning-bg) text-(--es-warning-text)",
  danger: "bg-(--es-danger-bg) text-(--es-danger-text)",
  info: "bg-(--es-info-bg) text-(--es-info-text)",
  neutral: "bg-(--es-pill-bg) text-(--es-secondary)",
};

export function Badge({
  children,
  variant = "neutral",
  pulseDot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {pulseDot && (
        <span className="h-1.5 w-1.5 rounded-full bg-(--es-success-dot) animate-pulse" />
      )}
      {children}
    </span>
  );
}
