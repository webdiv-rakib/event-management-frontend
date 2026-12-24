export type CheckInStatus =
  | "VALID"
  | "ALREADY_USED"
  | "WRONG_EVENT"
  | "FAKE"
  | "INVALID";

export type ScanSource = "camera" | "manual";

export interface CheckInVerifyInput {
  code: string;
  eventId?: string;
  gate?: string;
}

export interface CheckInResult {
  status: CheckInStatus;
  message: string;
  ticketCode: string;
  attendeeName: string | null;
  attendeeEmail: string | null;
  tierName: string | null;
  eventId: string | null;
  eventTitle: string | null;
  checkedInAt: string | null;
  previousCheckInAt: string | null;
  gate: string | null;
  scannedAt: string;
}

export interface ScanHistoryItem {
  id: string;
  code: string;
  status: CheckInStatus;
  attendeeName: string | null;
  tierName: string | null;
  eventTitle: string | null;
  previousCheckInAt: string | null;
  scannedAt: string;
  source: ScanSource;
}

export interface CheckInCounters {
  total: number;
  valid: number;
  alreadyUsed: number;
  invalid: number;
}

/** Raw BE-16 response shape (kept flexible while the backend contract stabilizes). */
export interface ApiCheckInResponse {
  status?: string;
  result?: string;
  outcome?: string;
  valid?: boolean;
  message?: string;
  ticketCode?: string | null;
  ticketNumber?: string | null;
  checkedInAt?: string | null;
  previousCheckInAt?: string | null;
  gate?: string | null;
  eventTitle?: string | null;
  eventId?: string | null;
  tierName?: string | null;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  ticket?: {
    id?: string;
    ticketCode?: string | null;
    ticketNumber?: string | null;
    status?: string | null;
    tierName?: string | null;
    holderName?: string | null;
    checkedInAt?: string | null;
    ticketType?: { name?: string | null } | null;
    event?: { id?: string | null; title?: string | null } | null;
  } | null;
  attendee?: {
    name?: string | null;
    email?: string | null;
  } | null;
  event?: {
    id?: string | null;
    title?: string | null;
  } | null;
}
