import { cn } from "@/lib/format";

/** Centered page frame for the payment result pages (matches Checkout width/spacing). */
export function ResultFrame({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 pt-10 pb-14 sm:px-6",
        wide ? "max-w-[960px]" : "max-w-[640px]"
      )}
    >
      {children}
    </div>
  );
}

type Tone = "success" | "danger" | "warning" | "info";

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-(--es-success-bg) text-(--es-success-text)",
  danger: "bg-(--es-danger-bg) text-(--es-danger-text)",
  warning: "bg-(--es-warning-bg) text-(--es-warning-text)",
  info: "bg-(--es-info-bg) text-(--es-info-text)",
};

interface ResultHeaderProps {
  tone: Tone;
  icon: React.ReactNode;
  title: string;
  message: string;
  /** Pages announce changes (e.g. "Confirming…" → "Payment successful") politely. */
  live?: boolean;
}

export function ResultHeader({ tone, icon, title, message, live = true }: ResultHeaderProps) {
  return (
    <div
      className="flex flex-col items-center gap-3 text-center"
      role={live ? "status" : undefined}
      aria-live={live ? "polite" : undefined}
    >
      <span className={cn("flex h-14 w-14 items-center justify-center rounded-full", TONE_CLASSES[tone])}>
        {icon}
      </span>
      <h1 className="text-[26px] font-bold tracking-tight">{title}</h1>
      <p className="max-w-[460px] text-[15px] text-(--es-muted)">{message}</p>
    </div>
  );
}
