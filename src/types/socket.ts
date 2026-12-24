import type { CheckInCounters, CheckInStatus } from "@/types/checkin";

export type SocketConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

/** Raw `checkin:update` payload from BE-17 (flexible while the contract settles). */
export interface CheckInUpdatePayload {
  eventId?: string | null;
  status?: CheckInStatus | string | null;
  ticketId?: string | null;
  ticketCode?: string | null;
  attendeeName?: string | null;
  attendee?: { name?: string | null } | null;
  tierName?: string | null;
  gate?: string | null;
  checkedInAt?: string | null;
  scannedAt?: string | null;
  checkedInCount?: number | null;
  totalCheckedIn?: number | null;
  counters?: Partial<CheckInCounters> | null;
}

export interface LiveCheckInItem {
  id: string;
  eventId: string;
  status: CheckInStatus;
  attendeeName: string | null;
  tierName: string | null;
  gate: string | null;
  at: string;
}

/** Raw `inventory:update` payload — tier stock broadcast for an event room. */
export interface InventoryUpdatePayload {
  eventId?: string | null;
  remaining?: number | null;
  soldOut?: boolean | null;
  tiers?: Array<{
    id?: string | null;
    tierId?: string | null;
    remaining?: number | null;
    sold?: number | null;
    capacity?: number | null;
  }> | null;
  [key: string]: unknown;
}

export interface UseEventSocketOptions {
  enabled?: boolean;
}

export interface UseEventSocketResult {
  status: SocketConnectionStatus;
  isConnected: boolean;
  checkIns: LiveCheckInItem[];
  latestCheckIn: LiveCheckInItem | null;
  latestInventory: InventoryUpdatePayload | null;
  counters: CheckInCounters;
  /** Live checked-in attendee count (valid scans). */
  attendeeCount: number;
}
