import { ApiError, axiosInstance } from "@/lib/axios";
import { DEMO_TOKEN_PREFIX, bookingSource } from "@/lib/data-mode";
import type { ApiResponse } from "@/types";
import type {
  ApiCheckInResponse,
  CheckInResult,
  CheckInStatus,
  CheckInVerifyInput,
} from "@/types/checkin";

const DEMO_SCANS = new Map<string, { checkedInAt: string; gate: string }>();

export function parseStatus(raw: string | undefined | null): CheckInStatus | null {
  if (!raw) return null;
  const normalized = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  switch (normalized) {
    case "VALID":
    case "SUCCESS":
    case "CHECKED_IN":
    case "OK":
      return "VALID";
    case "ALREADY_USED":
    case "USED":
    case "ALREADY_CHECKED_IN":
    case "DUPLICATE":
      return "ALREADY_USED";
    case "WRONG_EVENT":
    case "EVENT_MISMATCH":
      return "WRONG_EVENT";
    case "FAKE":
    case "TAMPERED":
    case "FORGED":
    case "INVALID_SIGNATURE":
      return "FAKE";
    case "INVALID":
    case "NOT_FOUND":
    case "EXPIRED":
    case "CANCELLED":
    case "REFUNDED":
      return "INVALID";
    default:
      return null;
  }
}

function defaultMessageForStatus(status: CheckInStatus): string {
  switch (status) {
    case "VALID":
      return "Ticket verified. Entry approved.";
    case "ALREADY_USED":
      return "This ticket was already scanned at a gate.";
    case "WRONG_EVENT":
      return "This ticket belongs to a different event.";
    case "FAKE":
      return "Ticket signature could not be verified — possible counterfeit.";
    case "INVALID":
      return "No valid ticket matched this code.";
  }
}

function inferStatusFromError(error: ApiError): CheckInStatus | null {
  // Every refused scan is a 409; the exact reason is in the response data.
  const sent = (error.data as ApiCheckInResponse | null | undefined)?.status;
  const exact = parseStatus(sent);
  if (exact) return exact;

  const msg = error.message.toLowerCase();

  if (
    msg.includes("already used") ||
    msg.includes("already checked") ||
    msg.includes("already scanned")
  ) {
    return "ALREADY_USED";
  }
  if (msg.includes("wrong event") || msg.includes("different event")) {
    return "WRONG_EVENT";
  }
  if (
    msg.includes("fake") ||
    msg.includes("forged") ||
    msg.includes("signature") ||
    msg.includes("tamper")
  ) {
    return "FAKE";
  }
  if (error.statusCode === 400 || error.statusCode === 404 || error.statusCode === 422) {
    return "INVALID";
  }
  return null;
}

/** A QR token is far too long to show, so only its start is used as a label. */
function shortCode(code: string): string {
  return code.length > 40 ? `${code.slice(0, 16)}…` : code;
}

function normalizeCheckInPayload(
  raw: ApiCheckInResponse | undefined,
  fallbackCode: string,
  fallbackMessage?: string,
  fallbackGate?: string
): CheckInResult {
  const now = new Date().toISOString();
  const explicitStatus = parseStatus(raw?.status ?? raw?.result ?? raw?.outcome);
  const status: CheckInStatus =
    explicitStatus ?? (raw?.valid === true ? "VALID" : "INVALID");

  const ticketCode =
    raw?.ticketCode ??
    raw?.ticketNumber ??
    raw?.ticket?.ticketCode ??
    raw?.ticket?.ticketNumber ??
    shortCode(fallbackCode);

  const previousCheckInAt =
    raw?.previousCheckInAt ??
    (status === "ALREADY_USED"
      ? (raw?.checkedInAt ?? raw?.ticket?.checkedInAt ?? null)
      : null);

  return {
    status,
    message: raw?.message || fallbackMessage || defaultMessageForStatus(status),
    ticketCode,
    attendeeName:
      raw?.attendeeName ??
      raw?.attendee?.name ??
      raw?.ticket?.holderName ??
      null,
    attendeeEmail: raw?.attendeeEmail ?? raw?.attendee?.email ?? null,
    tierName:
      raw?.tierName ??
      raw?.ticket?.tierName ??
      raw?.ticket?.ticketType?.name ??
      null,
    eventId: raw?.eventId ?? raw?.event?.id ?? raw?.ticket?.event?.id ?? null,
    eventTitle:
      raw?.eventTitle ?? raw?.event?.title ?? raw?.ticket?.event?.title ?? null,
    checkedInAt:
      status === "VALID"
        ? (raw?.checkedInAt ?? raw?.ticket?.checkedInAt ?? now)
        : (raw?.checkedInAt ?? raw?.ticket?.checkedInAt ?? null),
    previousCheckInAt,
    gate: raw?.gate ?? fallbackGate ?? null,
    scannedAt: now,
  };
}

async function verifyDemoCheckIn(
  input: CheckInVerifyInput
): Promise<CheckInResult> {
  await new Promise<void>((resolve) => setTimeout(resolve, 350));

  const now = new Date().toISOString();
  const rawCode = input.code.trim();
  const cleanedCode = rawCode.startsWith(DEMO_TOKEN_PREFIX)
    ? rawCode.slice(DEMO_TOKEN_PREFIX.length)
    : rawCode;
  const upper = cleanedCode.toUpperCase();
  const gate = input.gate?.trim() || "Gate A";

  if (upper === "DEMO-FAKE" || upper.includes("FAKE")) {
    return {
      status: "FAKE",
      message: "Demo: Signature mismatch — do not admit.",
      ticketCode: cleanedCode,
      attendeeName: null,
      attendeeEmail: null,
      tierName: null,
      eventId: null,
      eventTitle: null,
      checkedInAt: null,
      previousCheckInAt: null,
      gate,
      scannedAt: now,
    };
  }

  if (upper === "DEMO-WRONG" || upper.includes("WRONG")) {
    return {
      status: "WRONG_EVENT",
      message: "Demo: This pass is registered for Dhaka Design Summit.",
      ticketCode: cleanedCode,
      attendeeName: "Nadia Rahman",
      attendeeEmail: "nadia@example.com",
      tierName: "General Admission",
      eventId: "demo-event-other",
      eventTitle: "Dhaka Design Summit",
      checkedInAt: null,
      previousCheckInAt: null,
      gate,
      scannedAt: now,
    };
  }

  if (upper === "DEMO-USED" || upper.includes("USED")) {
    return {
      status: "ALREADY_USED",
      message: "Demo: Pass was already checked in earlier today.",
      ticketCode: cleanedCode,
      attendeeName: "Tanvir Ahmed",
      attendeeEmail: "tanvir@example.com",
      tierName: "VIP Pass",
      eventId: input.eventId ?? "demo-event-1",
      eventTitle: "Demo Event Pass",
      checkedInAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
      previousCheckInAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
      gate: "Gate B",
      scannedAt: now,
    };
  }

  if (upper === "DEMO-VALID" || upper.startsWith("DEMO-") || upper.startsWith("TKT-")) {
    const previous = DEMO_SCANS.get(upper);
    if (previous) {
      return {
        status: "ALREADY_USED",
        message: `Demo: Already scanned at ${previous.gate}.`,
        ticketCode: cleanedCode,
        attendeeName: "Rafiq Hasan",
        attendeeEmail: "rafiq@example.com",
        tierName: "VIP Pass",
        eventId: input.eventId ?? "demo-event-1",
        eventTitle: "Demo Event Pass",
        checkedInAt: previous.checkedInAt,
        previousCheckInAt: previous.checkedInAt,
        gate: previous.gate,
        scannedAt: now,
      };
    }

    DEMO_SCANS.set(upper, { checkedInAt: now, gate });
    return {
      status: "VALID",
      message: "Demo: Ticket verified. Entry approved.",
      ticketCode: cleanedCode,
      attendeeName: "Rafiq Hasan",
      attendeeEmail: "rafiq@example.com",
      tierName: "VIP Pass",
      eventId: input.eventId ?? "demo-event-1",
      eventTitle: "Demo Event Pass",
      checkedInAt: now,
      previousCheckInAt: null,
      gate,
      scannedAt: now,
    };
  }

  return {
    status: "INVALID",
    message: "Demo: Ticket code not found.",
    ticketCode: cleanedCode,
    attendeeName: null,
    attendeeEmail: null,
    tierName: null,
    eventId: null,
    eventTitle: null,
    checkedInAt: null,
    previousCheckInAt: null,
    gate,
    scannedAt: now,
  };
}

export const checkinService = {
  /**
   * Verifies an attendee QR token for one event against POST /checkin/verify.
   * Uses local demo responses only when bookingSource() === "demo".
   */
  async verifyTicket(input: CheckInVerifyInput): Promise<CheckInResult> {
    const code = input.code.trim();
    if (!code) {
      throw new ApiError(400, "Enter or scan a ticket code first.");
    }

    if (bookingSource() === "demo") {
      return verifyDemoCheckIn({ ...input, code });
    }

    if (!input.eventId) {
      throw new ApiError(400, "Choose the event you are checking tickets for first.");
    }
    const payload = { qrToken: code, eventId: input.eventId };

    try {
      const { data } = await axiosInstance.post<ApiResponse<ApiCheckInResponse>>(
        "/checkin/verify",
        payload
      );
      return normalizeCheckInPayload(
        data.data,
        code,
        data.message,
        input.gate?.trim()
      );
    } catch (error) {
      if (error instanceof ApiError) {
        const inferred = inferStatusFromError(error);
        if (inferred) {
          const body = error.data as ApiCheckInResponse | null | undefined;
          return {
            status: inferred,
            message: error.message || defaultMessageForStatus(inferred),
            ticketCode: body?.ticketNumber ?? shortCode(code),
            attendeeName: null,
            attendeeEmail: null,
            tierName: null,
            eventId: input.eventId ?? null,
            eventTitle: null,
            checkedInAt: body?.checkedInAt ?? null,
            previousCheckInAt:
              inferred === "ALREADY_USED" ? (body?.checkedInAt ?? null) : null,
            // The API does not say at which gate a used ticket was scanned before.
            gate: inferred === "ALREADY_USED" ? null : input.gate?.trim() || null,
            scannedAt: new Date().toISOString(),
          };
        }
      }
      throw error;
    }
  },
};
