import { cn } from "@/lib/format";

export type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  pulseDot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-[#E5F5EC] text-[#0B6635]",
  warning: "bg-[#FFF1D6] text-[#7F4C00]",
  danger: "bg-[#FDE6EB] text-[#A80E36]",
  info: "bg-[#E7EEFE] text-[#1D43B0]",
  neutral: "bg-[#F1F2F4] text-[#454B57]",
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
        <span className="h-1.5 w-1.5 rounded-full bg-[#12A150] animate-pulse" />
      )}
      {children}
    </span>
  );
}
