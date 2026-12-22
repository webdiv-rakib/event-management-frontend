"use client";

import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatCountdown, type CountdownMilestone } from "@/hooks/useCountdown";

const ANNOUNCE: Record<CountdownMilestone, string> = {
  start: "Your tickets are reserved while you complete payment.",
  "5min": "Less than 5 minutes left to complete payment.",
  "2min": "Less than 2 minutes left to complete payment.",
  "1min": "Less than 1 minute left to complete payment.",
  "30s": "30 seconds left to complete payment.",
  expired: "Your reservation has expired.",
};

export function ReservationTimer({
  remainingMs,
  milestone,
}: {
  remainingMs: number;
  milestone: CountdownMilestone;
}) {
  const urgent = remainingMs <= 60_000;
  return (
    <>
      {/* Visible ticking timer: not announced every second. */}
      <Badge variant={urgent ? "danger" : "warning"} className="h-8 px-3">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span role="timer" aria-live="off" aria-atomic="true">
          {remainingMs > 0 ? `Held for ${formatCountdown(remainingMs)}` : "Reservation expired"}
        </span>
      </Badge>
      {/* Polite announcement only when a milestone is crossed. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {ANNOUNCE[milestone]}
      </p>
    </>
  );
}
