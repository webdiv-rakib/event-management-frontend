"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Camera,
  Keyboard,
  Loader2,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import { UserMenu } from "@/components/layout/UserMenu";
import { QrViewfinder } from "@/components/scanner/QrViewfinder";
import {
  CHECKIN_STATUS_THEME,
  ScannerResultCard,
} from "@/components/scanner/ScannerResultCard";
import { Badge } from "@/components/ui/Badge";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { bookingSource } from "@/lib/data-mode";
import { cn } from "@/lib/format";
import { checkinService } from "@/services/checkin.service";
import { organizerService } from "@/services/organizer.service";
import { getDefaultRouteForRole } from "@/types";
import type {
  CheckInCounters,
  CheckInResult,
  ScanHistoryItem,
  ScanSource,
} from "@/types/checkin";
import type { EventItem } from "@/types/event";

const MAX_HISTORY = 25;
const DEMO_SAMPLE_CODES = [
  "DEMO-VALID",
  "DEMO-USED",
  "DEMO-WRONG",
  "DEMO-FAKE",
];

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

function formatScanTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-BD", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function StaffScannerClient() {
  const { user } = useAuth();
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );
  const isDemo = bookingSource() === "demo";

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [gate, setGate] = useState("Gate A");
  const [manualCode, setManualCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [activeResult, setActiveResult] = useState<CheckInResult | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [counters, setCounters] = useState<CheckInCounters>({
    total: 0,
    valid: 0,
    alreadyUsed: 0,
    invalid: 0,
  });

  // Guards rapid duplicate QR callbacks before React re-renders.
  const busyRef = useRef(false);
  const lastDecodedRef = useRef<{ code: string; at: number } | null>(null);

  useEffect(() => {
    if (!user || user.role === "EVENT_STAFF") return;
    let active = true;
    organizerService
      .getMyEvents({ limit: 50 })
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setEvents(res.data);
        }
      })
      .catch(() => {
        // Optional event selector — scanner still works without event list.
      });
    return () => {
      active = false;
    };
  }, [user]);

  const recordOutcome = useCallback(
    (result: CheckInResult, code: string, source: ScanSource) => {
      setCounters((prev) => ({
        total: prev.total + 1,
        valid: prev.valid + (result.status === "VALID" ? 1 : 0),
        alreadyUsed:
          prev.alreadyUsed + (result.status === "ALREADY_USED" ? 1 : 0),
        invalid:
          prev.invalid +
          (result.status === "INVALID" ||
          result.status === "FAKE" ||
          result.status === "WRONG_EVENT"
            ? 1
            : 0),
      }));

      setHistory((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            code: result.ticketCode || code,
            status: result.status,
            attendeeName: result.attendeeName,
            tierName: result.tierName,
            eventTitle: result.eventTitle,
            previousCheckInAt: result.previousCheckInAt,
            scannedAt: result.scannedAt,
            source,
          },
          ...prev,
        ].slice(0, MAX_HISTORY)
      );
    },
    []
  );

  const verifyCode = useCallback(
    async (rawCode: string, source: ScanSource) => {
      const code = rawCode.trim();
      if (!code || busyRef.current) return;

      if (source === "camera") {
        const last = lastDecodedRef.current;
        if (last && last.code === code && Date.now() - last.at < 2500) {
          return;
        }
        lastDecodedRef.current = { code, at: Date.now() };
      }

      if (!isOnline && !isDemo) {
        toast.error("You are offline. Reconnect to verify tickets.");
        return;
      }

      busyRef.current = true;
      setVerifying(true);

      try {
        const result = await checkinService.verifyTicket({
          code,
          eventId: selectedEventId || undefined,
          gate: gate.trim() || undefined,
        });
        setActiveResult(result);
        recordOutcome(result, code, source);
        if (source === "manual") setManualCode("");
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not verify ticket. Please try again."
        );
        busyRef.current = false;
      } finally {
        setVerifying(false);
      }
    },
    [gate, isDemo, isOnline, recordOutcome, selectedEventId]
  );

  const handleScanNext = useCallback(() => {
    setActiveResult(null);
    busyRef.current = false;
    lastDecodedRef.current = null;
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    // Allow manual override even while a previous result card is visible.
    busyRef.current = false;
    void verifyCode(manualCode, "manual");
  };

  const backHref = user
    ? user.role === "EVENT_STAFF"
      ? "/"
      : getDefaultRouteForRole(user.role)
    : "/";

  return (
    <div className="min-h-screen bg-(--es-canvas) text-(--es-ink)">
      {/* Sticky mobile-first StaffScanner header */}
      <header className="sticky top-0 z-30 border-b border-(--es-border) bg-(--es-surface)/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={backHref}
              aria-label="Back to dashboard"
              className="es-icon-btn shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="hidden sm:block">
              <Logo href="/" size="sm" />
            </div>
            <div className="min-w-0 sm:border-l sm:border-(--es-border) sm:pl-3">
              <h1 className="truncate text-[15px] font-bold">
                QR Check-in Scanner
              </h1>
              <p className="truncate text-[12px] text-(--es-muted)">
                {gate.trim() || "Main Gate"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge
              variant={isOnline ? "success" : "danger"}
              pulseDot={isOnline}
              className="shrink-0"
            >
              {isOnline ? (
                <Wifi className="h-3 w-3" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isOnline ? "Online" : "Offline"}</span>
            </Badge>
            <ThemeToggle />
            <UserMenu compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 pb-12">
        <DemoLabel areas={["booking"]} bare />
        {/* Gate & event context bar */}
        <section className="es-card mb-4 grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-[1fr_160px]">
          <div>
            <label
              htmlFor="scanner-event"
              className="mb-1 block text-[11px] font-semibold tracking-wide text-(--es-muted) uppercase"
            >
              Event scope
            </label>
            {!isDemo && user?.role === "EVENT_STAFF" ? (
              <input
                id="scanner-event"
                type="text"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value.trim())}
                placeholder="Paste the event ID from your organizer"
                autoComplete="off"
                spellCheck={false}
                className="es-input h-10 text-[13px]"
              />
            ) : (
            <select
              id="scanner-event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="es-input h-10 text-[13px]"
            >
              <option value="">
                {isDemo ? "All authorized events" : "Choose an event"}
              </option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            )}
          </div>

          <div>
            <label
              htmlFor="scanner-gate"
              className="mb-1 block text-[11px] font-semibold tracking-wide text-(--es-muted) uppercase"
            >
              Gate / checkpoint
            </label>
            <input
              id="scanner-gate"
              type="text"
              value={gate}
              onChange={(e) => setGate(e.target.value)}
              placeholder="Gate A"
              maxLength={40}
              className="es-input h-10 text-[13px]"
            />
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start">
          {/* Left column: viewfinder + result card + manual fallback */}
          <div className="space-y-4">
            {verifying && (
              <div
                role="status"
                className="flex items-center justify-center gap-2.5 rounded-[16px] border border-(--es-border) bg-(--es-surface) px-4 py-3 text-sm font-semibold text-(--es-ink)"
              >
                <Loader2 className="h-4 w-4 animate-spin text-(--es-primary)" />
                Verifying ticket...
              </div>
            )}

            {activeResult && (
              <ScannerResultCard
                result={activeResult}
                onScanNext={handleScanNext}
              />
            )}

            <QrViewfinder
              paused={verifying || activeResult !== null}
              onScan={(decoded) => {
                void verifyCode(decoded, "camera");
              }}
            />

            {/* Manual Ticket ID fallback */}
            <section className="es-card p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Keyboard
                  className="h-4 w-4 text-(--es-muted)"
                  aria-hidden="true"
                />
                <h2 className="text-[14px] font-semibold">
                  Manual ticket ID entry
                </h2>
              </div>
              <form
                onSubmit={handleManualSubmit}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Enter ticket code (e.g. TKT-7F3A-92C1)"
                  aria-label="Ticket code or QR token"
                  autoComplete="off"
                  autoCapitalize="characters"
                  className="es-input font-mono text-[13px]"
                />
                <button
                  type="submit"
                  disabled={verifying || !manualCode.trim()}
                  className="es-btn es-btn-primary shrink-0 sm:min-w-[112px]"
                >
                  {verifying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Verify"
                  )}
                </button>
              </form>

              {isDemo && (
                <div className="mt-3 border-t border-(--es-border-divider) pt-3">
                  <p className="mb-1.5 text-[11px] font-medium text-(--es-muted)">
                    Demo test codes (tap to fill):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_SAMPLE_CODES.map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setManualCode(sample)}
                        className="rounded-md border border-(--es-border-control) bg-(--es-surface-subtle) px-2 py-1 font-mono text-[11px] font-semibold text-(--es-label) transition hover:border-(--es-primary)/40 hover:bg-(--es-rose-soft)/50"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right column: counters + recent scans feed */}
          <div className="space-y-4">
            <section
              aria-label="Scan counters"
              className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
            >
              <div className="es-card p-3.5">
                <p className="text-[11px] font-semibold tracking-wide text-(--es-muted) uppercase">
                  Total
                </p>
                <p className="mt-1 text-2xl font-bold text-(--es-ink)">
                  {counters.total}
                </p>
              </div>
              <div className="rounded-[14px] border border-(--es-success-text)/35 bg-(--es-success-bg)/60 p-3.5">
                <p className="text-[11px] font-semibold tracking-wide text-(--es-success-text) uppercase">
                  Valid
                </p>
                <p className="mt-1 text-2xl font-bold text-(--es-success-text)">
                  {counters.valid}
                </p>
              </div>
              <div className="rounded-[14px] border border-(--es-warning-text)/35 bg-(--es-warning-bg)/60 p-3.5">
                <p className="text-[11px] font-semibold tracking-wide text-(--es-warning-text) uppercase">
                  Used
                </p>
                <p className="mt-1 text-2xl font-bold text-(--es-warning-text)">
                  {counters.alreadyUsed}
                </p>
              </div>
              <div className="rounded-[14px] border border-(--es-rose-border) bg-(--es-danger-bg)/60 p-3.5">
                <p className="text-[11px] font-semibold tracking-wide text-(--es-danger-text) uppercase">
                  Rejected
                </p>
                <p className="mt-1 text-2xl font-bold text-(--es-danger-text)">
                  {counters.invalid}
                </p>
              </div>
            </section>

            <section className="es-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-(--es-border-divider) px-4 py-3">
                <h2 className="text-[14px] font-semibold">
                  Recent scans ({history.length})
                </h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-(--es-muted) transition hover:text-(--es-danger-text)"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-(--es-secondary)">
                    No scans yet in this session
                  </p>
                  <p className="mt-1 text-xs text-(--es-subtle)">
                    Verified passes will appear here with their gate status and
                    timestamp.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-(--es-border-divider)">
                  {history.map((item) => {
                    const theme = CHECKIN_STATUS_THEME[item.status];
                    const badgeVariant =
                      item.status === "VALID"
                        ? "success"
                        : item.status === "ALREADY_USED"
                          ? "warning"
                          : "danger";
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-mono text-[13px] font-semibold text-(--es-ink)">
                              {item.code}
                            </span>
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] text-(--es-subtle)"
                              title={
                                item.source === "camera"
                                  ? "Scanned via camera"
                                  : "Entered manually"
                              }
                            >
                              {item.source === "camera" ? (
                                <Camera className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Keyboard
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                          </div>
                          <p className="truncate text-[12px] text-(--es-muted)">
                            {item.attendeeName || "Unknown attendee"}
                            {item.tierName ? ` · ${item.tierName}` : ""}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge
                            variant={badgeVariant}
                            className={cn("h-5 px-2 text-[11px]")}
                          >
                            {theme.label}
                          </Badge>
                          <span className="text-[11px] text-(--es-subtle)">
                            {formatScanTime(item.scannedAt)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
