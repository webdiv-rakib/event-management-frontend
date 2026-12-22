"use client";

import { useEffect, useState } from "react";

export type CountdownMilestone =
  | "start"
  | "5min"
  | "2min"
  | "1min"
  | "30s"
  | "expired";

export function getMilestone(remainingMs: number): CountdownMilestone {
  if (remainingMs <= 0) return "expired";
  if (remainingMs <= 30_000) return "30s";
  if (remainingMs <= 60_000) return "1min";
  if (remainingMs <= 120_000) return "2min";
  if (remainingMs <= 300_000) return "5min";
  return "start";
}

/**
 * Time left until the server's expiresAt. Every tick recomputes from the clock,
 * so it stays correct after a refresh, a sleeping tab, or a throttled timer.
 */
export function useCountdown(expiresAt: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [expiresAt]);

  const target = expiresAt ? new Date(expiresAt).getTime() : NaN;
  const hasTimer = Number.isFinite(target);
  const remainingMs = hasTimer ? Math.max(target - now, 0) : null;
  return {
    hasTimer,
    remainingMs,
    expired: remainingMs !== null && remainingMs <= 0,
    milestone: remainingMs === null ? null : getMilestone(remainingMs),
  };
}

export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
