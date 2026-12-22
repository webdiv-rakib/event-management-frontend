import Link from "next/link";
import { Check } from "lucide-react";
import { ROUTES } from "@/config/navigation";
import { cn } from "@/lib/format";

const STEPS = ["Tickets", "Payment", "Confirmation"] as const;

interface CheckoutShellProps {
  eventId: string | null;
  eventTitle: string | null;
  /** 1 = Tickets, 2 = Payment. Confirmation (3) is FE-12. */
  step: 1 | 2;
  children: React.ReactNode;
}

export function CheckoutShell({ eventId, eventTitle, step, children }: CheckoutShellProps) {
  const title = eventTitle ?? "your event";
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-10 sm:px-6 lg:px-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li>
            {eventId && eventTitle ? (
              <Link
                href={ROUTES.EVENT_DETAIL(eventId)}
                className="font-medium hover:text-(--es-link) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
              >
                {eventTitle}
              </Link>
            ) : (
              <Link href={ROUTES.EVENTS} className="font-medium hover:text-(--es-link)">
                Events
              </Link>
            )}
          </li>
          <li aria-hidden="true" className="text-(--es-muted)">/</li>
          <li aria-current="page" className="text-(--es-muted)">Checkout</li>
        </ol>
      </nav>

      <div className="es-card rounded-[20px] p-5 sm:px-8 sm:py-7">
        <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-[26px]">
          Checkout — {title}
        </h1>

        <ol className="mt-5 mb-6 flex flex-wrap border-b border-(--es-border)" aria-label="Checkout steps">
          {STEPS.map((label, i) => {
            const n = i + 1;
            const state = n < step ? "done" : n === step ? "on" : "todo";
            return (
              <li
                key={label}
                aria-current={state === "on" ? "step" : undefined}
                className={cn(
                  "flex min-w-[90px] flex-1 basis-[90px] flex-col items-center gap-1.5 border-b-2 border-transparent px-1 pt-2 pb-3.5 text-[13px] text-(--es-muted)",
                  state === "on" && "border-(--es-primary) font-medium text-(--es-ink)",
                  state === "done" && "text-(--es-success-text)"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold",
                    state === "on" && "border-(--es-primary) bg-(--es-primary) text-white",
                    state === "done" && "border-(--es-success-dot) bg-(--es-success-bg)",
                    state === "todo" && "border-(--es-border-control)"
                  )}
                >
                  {state === "done" ? <Check className="h-3.5 w-3.5" /> : n}
                </span>
                {label}
                {state === "done" && <span className="sr-only"> (completed)</span>}
              </li>
            );
          })}
        </ol>
        {children}
      </div>
    </div>
  );
}

interface StepFooterProps {
  step: 1 | 2;
  totalLabel: string;
  detail?: string;
  children: React.ReactNode;
}

export function StepFooter({ step, totalLabel, detail, children }: StepFooterProps) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 border-t border-(--es-border) pt-5">
      <div className="min-w-[160px] flex-[0_1_220px]">
        <p className="mb-2 text-[13px] text-(--es-muted)">Step {step} of {STEPS.length}</p>
        <div className="h-[5px] overflow-hidden rounded-full bg-(--es-track)" aria-hidden="true">
          <div className="h-full rounded-full bg-(--es-primary)" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
      </div>
      <div className="ml-auto text-right">
        <p className="text-lg font-bold">Total: {totalLabel}</p>
        {detail && <p className="mt-0.5 text-xs text-(--es-muted)">{detail}</p>}
      </div>
      <div className="flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">{children}</div>
    </div>
  );
}
