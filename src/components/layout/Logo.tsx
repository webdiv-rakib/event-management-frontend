import Link from "next/link";
import { cn } from "@/lib/format";

interface LogoProps {
  href?: string | null;
  size?: "sm" | "md";
  showWordmark?: boolean;
  className?: string;
}

export function LogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="5" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)" />
    </svg>
  );
}

export function Logo({
  href = "/",
  size = "md",
  showWordmark = true,
  className,
}: LogoProps) {
  const iconBoxClass =
    size === "sm"
      ? "h-[34px] w-[34px] rounded-[9px]"
      : "h-[40px] w-[40px] rounded-[11px]";
  const svgClass = size === "sm" ? "h-5 w-5" : "h-6 w-6";
  const textClass =
    size === "sm"
      ? "text-[16px] font-bold tracking-[-0.01em] text-(--es-ink)"
      : "text-[18px] font-bold tracking-[-0.01em] text-(--es-ink)";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-(--es-primary) text-white",
          iconBoxClass
        )}
      >
        <LogoMark className={svgClass} />
      </span>
      {showWordmark && <span className={textClass}>EventSphere</span>}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className="inline-flex shrink-0 items-center">
      {content}
    </Link>
  );
}
