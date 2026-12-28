"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ScanLine,
  ShieldX,
  Ticket,
  User,
  XCircle,
} from "lucide-react";
import { cn, formatDate } from "@/lib/format";
import type { CheckInResult, CheckInStatus } from "@/types/checkin";

interface StatusTheme {
  label: string;
  headline: string;
  container: string;
  iconBg: string;
  badge: string;
  icon: typeof CheckCircle2;
}

export const CHECKIN_STATUS_THEME: Record<CheckInStatus, StatusTheme> = {
  VALID: {
    label: "Valid",
    headline: "Valid — let them in",
    container: "border-(--es-success-text)/35 bg-(--es-success-bg) text-(--es-success-text)",
    iconBg: "bg-[#0B6635] text-white",
    badge: "bg-[#0B6635] text-white",
    icon: CheckCircle2,
  },
  ALREADY_USED: {
    label: "Already used",
    headline: "Already checked in",
    container: "border-(--es-warning-text)/35 bg-(--es-warning-bg) text-(--es-warning-text)",
    iconBg: "bg-[#B45309] text-white",
    badge: "bg-[#7F4C00] text-white",
    icon: AlertTriangle,
  },
  WRONG_EVENT: {
    label: "Wrong event",
    headline: "Wrong event — do not admit",
    container: "border-(--es-rose-border) bg-(--es-danger-bg) text-(--es-danger-text)",
    iconBg: "bg-[#A80E36] text-white",
    badge: "bg-[#A80E36] text-white",
    icon: XCircle,
  },
  FAKE: {
    label: "Fake ticket",
    headline: "Unverified signature — do not admit",
    container: "border-(--es-rose-border) bg-(--es-danger-bg) text-(--es-danger-text)",
    iconBg: "bg-[#A80E36] text-white",
    badge: "bg-[#A80E36] text-white",
    icon: ShieldX,
  },
  INVALID: {
    label: "Invalid",
    headline: "Invalid ticket — do not admit",
    container: "border-(--es-rose-border) bg-(--es-danger-bg) text-(--es-danger-text)",
    iconBg: "bg-[#A80E36] text-white",
    badge: "bg-[#A80E36] text-white",
    icon: XCircle,
  },
};

function formatCheckInTime(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString("en-BD", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

interface ScannerResultCardProps {
  result: CheckInResult;
  onScanNext: () => void;
}

export function ScannerResultCard({
  result,
  onScanNext,
}: ScannerResultCardProps) {
  const theme = CHECKIN_STATUS_THEME[result.status];
  const Icon = theme.icon;
  const previousTime = formatCheckInTime(result.previousCheckInAt);
  const previousDate = result.previousCheckInAt
    ? formatDate(result.previousCheckInAt)
    : null;
  const verifiedTime = formatCheckInTime(result.checkedInAt);

  return (
    <section
      role="status"
      aria-live="assertive"
      className={cn(
        "rounded-[20px] border-2 p-5 shadow-sm transition-all",
        theme.container
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
            theme.iconBg
          )}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase",
              theme.badge
            )}
          >
            {theme.label}
          </span>
          <h2 className="mt-1.5 text-[20px] leading-tight font-bold">
            {theme.headline}
          </h2>
          <p className="mt-1 text-[13px] opacity-90">{result.message}</p>
        </div>
      </div>

      {result.status === "ALREADY_USED" && (previousTime || previousDate) && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-(--es-surface)/75 px-3.5 py-2.5 text-[13px] font-semibold">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Previously checked in:{" "}
            {previousDate ? `${previousDate} at ` : ""}
            {previousTime ?? ""}
            {result.gate ? ` (${result.gate})` : ""}
          </span>
        </div>
      )}

      <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl bg-(--es-surface)/75 p-3.5 text-[13px] text-(--es-ink) sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <Ticket
            className="mt-0.5 h-4 w-4 shrink-0 text-(--es-muted)"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-(--es-muted)">
              Ticket code
            </dt>
            <dd className="truncate font-mono text-[13px] font-semibold">
              {result.ticketCode}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <User
            className="mt-0.5 h-4 w-4 shrink-0 text-(--es-muted)"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-(--es-muted)">Attendee</dt>
            <dd className="truncate font-semibold">
              {result.attendeeName || "—"}
            </dd>
            {result.attendeeEmail && (
              <dd className="truncate text-[11px] text-(--es-muted)">
                {result.attendeeEmail}
              </dd>
            )}
          </div>
        </div>

        {result.tierName && (
          <div>
            <dt className="text-[11px] font-medium text-(--es-muted)">Tier</dt>
            <dd className="font-semibold">{result.tierName}</dd>
          </div>
        )}

        {result.eventTitle && (
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-(--es-muted)">Event</dt>
            <dd className="truncate font-semibold">{result.eventTitle}</dd>
          </div>
        )}

        {result.status === "VALID" && verifiedTime && (
          <div>
            <dt className="text-[11px] font-medium text-(--es-muted)">
              Checked in at
            </dt>
            <dd className="font-semibold">
              {verifiedTime}
              {result.gate ? ` · ${result.gate}` : ""}
            </dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={onScanNext}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#141826] px-4 text-[14px] font-semibold text-white transition hover:bg-[#23293d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141826]"
      >
        <ScanLine className="h-4 w-4" aria-hidden="true" />
        Scan next
      </button>
    </section>
  );
}
