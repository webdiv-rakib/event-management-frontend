"use client";

import { useEffect, useRef, useState } from "react";
import { acquireSocket, releaseSocket } from "@/lib/socket";
import { parseStatus } from "@/services/checkin.service";
import type { CheckInCounters } from "@/types/checkin";
import type {
  CheckInUpdatePayload,
  InventoryUpdatePayload,
  LiveCheckInItem,
  SocketConnectionStatus,
  UseEventSocketOptions,
  UseEventSocketResult,
} from "@/types/socket";

const MAX_FEED_ITEMS = 50;

const EMPTY_COUNTERS: CheckInCounters = {
  total: 0,
  valid: 0,
  alreadyUsed: 0,
  invalid: 0,
};

interface SocketState {
  eventId: string | null;
  status: SocketConnectionStatus;
  checkIns: LiveCheckInItem[];
  latestInventory: InventoryUpdatePayload | null;
  counters: CheckInCounters;
}

const IDLE_STATE: SocketState = {
  eventId: null,
  status: "idle",
  checkIns: [],
  latestInventory: null,
  counters: EMPTY_COUNTERS,
};

function freshState(eventId: string): SocketState {
  return {
    eventId,
    status: "connecting",
    checkIns: [],
    latestInventory: null,
    counters: EMPTY_COUNTERS,
  };
}

function belongsToEvent(
  payloadEventId: string | null | undefined,
  eventId: string,
): boolean {
  return !payloadEventId || payloadEventId === eventId;
}

function toLiveCheckIn(
  payload: CheckInUpdatePayload,
  eventId: string,
  index: number,
): LiveCheckInItem {
  const at = payload.checkedInAt ?? payload.scannedAt ?? new Date().toISOString();
  return {
    id: `${payload.ticketCode ?? payload.ticketId ?? "scan"}-${at}-${index}`,
    eventId,
    status: parseStatus(payload.status ?? undefined) ?? "VALID",
    attendeeName: payload.attendeeName ?? payload.attendee?.name ?? null,
    tierName: payload.tierName ?? null,
    gate: payload.gate ?? null,
    at,
  };
}

function nextCounters(
  prev: CheckInCounters,
  payload: CheckInUpdatePayload,
  item: LiveCheckInItem,
): CheckInCounters {
  if (payload.counters) {
    return {
      total: payload.counters.total ?? prev.total,
      valid:
        payload.counters.valid ??
        payload.checkedInCount ??
        payload.totalCheckedIn ??
        prev.valid,
      alreadyUsed: payload.counters.alreadyUsed ?? prev.alreadyUsed,
      invalid: payload.counters.invalid ?? prev.invalid,
    };
  }
  return {
    total: prev.total + 1,
    valid: prev.valid + (item.status === "VALID" ? 1 : 0),
    alreadyUsed: prev.alreadyUsed + (item.status === "ALREADY_USED" ? 1 : 0),
    invalid:
      prev.invalid +
      (item.status === "VALID" || item.status === "ALREADY_USED" ? 0 : 1),
  };
}

interface ApiInventoryRow {
  eventId?: string;
  ticketTypeId?: string;
  availableQuantity?: number;
  soldQuantity?: number;
}

/** The server sends a list of changed ticket types; the UI works with one payload. */
function toInventoryPayload(
  raw: InventoryUpdatePayload | ApiInventoryRow[],
): InventoryUpdatePayload {
  if (!Array.isArray(raw)) return raw;
  return {
    eventId: raw[0]?.eventId ?? null,
    tiers: raw.map((row) => ({
      id: row.ticketTypeId,
      remaining: row.availableQuantity,
      sold: row.soldQuantity,
    })),
  };
}

/**
 * Subscribe to `inventory:update` for one event room.
 * Returns an unsubscribe function. Used by the organizer check-in view and
 * reusable from the event details page (FE-10) for live stock counts.
 */
export function subscribeInventoryUpdates(
  eventId: string,
  onUpdate: (payload: InventoryUpdatePayload) => void,
): () => void {
  const socket = acquireSocket();
  const handler = (raw: InventoryUpdatePayload | ApiInventoryRow[]) => {
    const payload = toInventoryPayload(raw);
    if (belongsToEvent(payload.eventId, eventId)) onUpdate(payload);
  };
  const join = () => socket.emit("join:event", { eventId });
  if (socket.connected) join();
  socket.on("connect", join);
  socket.on("inventory:update", handler);
  return () => {
    socket.off("connect", join);
    socket.off("inventory:update", handler);
    socket.emit("leave:event", { eventId });
    releaseSocket();
  };
}

/** Latest `inventory:update` for an event, or null until the first broadcast. */
export function useInventoryUpdate(
  eventId: string | null | undefined,
  options: UseEventSocketOptions = {},
): InventoryUpdatePayload | null {
  const enabled = options.enabled ?? true;
  const [latest, setLatest] = useState<{
    eventId: string;
    payload: InventoryUpdatePayload;
  } | null>(null);

  useEffect(() => {
    if (!enabled || !eventId) return;
    return subscribeInventoryUpdates(eventId, (payload) =>
      setLatest({ eventId, payload }),
    );
  }, [eventId, enabled]);

  if (!enabled || !eventId || !latest || latest.eventId !== eventId) {
    return null;
  }
  return latest.payload;
}

/**
 * Join one event room over Socket.IO (BE-17) and stream live check-ins
 * (`checkin:update`) and stock changes (`inventory:update`).
 * Cleans up every listener and leaves the room on unmount / event change.
 * State is keyed by eventId, so switching events resets the feed/counters
 * by derivation rather than by synchronously setting state in the effect.
 */
export function useEventSocket(
  eventId: string | null | undefined,
  options: UseEventSocketOptions = {},
): UseEventSocketResult {
  const enabled = options.enabled ?? true;
  const [state, setState] = useState<SocketState>(IDLE_STATE);
  const itemIndex = useRef(0);

  useEffect(() => {
    if (!enabled || !eventId) return;

    const socket = acquireSocket();
    const scoped = (prev: SocketState): SocketState =>
      prev.eventId === eventId ? prev : freshState(eventId);

    const handleConnect = () => {
      setState((prev) => ({ ...scoped(prev), status: "connected" }));
      socket.emit("join:event", { eventId });
    };
    const handleDisconnect = () =>
      setState((prev) => ({ ...scoped(prev), status: "disconnected" }));
    const handleConnectError = () =>
      setState((prev) => ({ ...scoped(prev), status: "error" }));
    const handleCheckIn = (payload: CheckInUpdatePayload) => {
      if (!payload || !belongsToEvent(payload.eventId, eventId)) return;
      itemIndex.current += 1;
      const item = toLiveCheckIn(payload, eventId, itemIndex.current);
      setState((prev) => {
        const base = scoped(prev);
        return {
          ...base,
          checkIns: [item, ...base.checkIns].slice(0, MAX_FEED_ITEMS),
          counters: nextCounters(base.counters, payload, item),
        };
      });
    };
    const handleInventory = (raw: InventoryUpdatePayload | ApiInventoryRow[]) => {
      const payload = toInventoryPayload(raw);
      if (!belongsToEvent(payload.eventId, eventId)) return;
      setState((prev) => ({ ...scoped(prev), latestInventory: payload }));
    };

    if (socket.connected) handleConnect();
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("checkin:update", handleCheckIn);
    socket.on("inventory:update", handleInventory);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("checkin:update", handleCheckIn);
      socket.off("inventory:update", handleInventory);
      socket.emit("leave:event", { eventId });
      releaseSocket();
    };
  }, [eventId, enabled]);

  const scopedState =
    enabled && eventId && state.eventId === eventId
      ? state
      : eventId && enabled
        ? freshState(eventId)
        : IDLE_STATE;

  return {
    status: scopedState.status,
    isConnected: scopedState.status === "connected",
    checkIns: scopedState.checkIns,
    latestCheckIn: scopedState.checkIns[0] ?? null,
    latestInventory: scopedState.latestInventory,
    counters: scopedState.counters,
    attendeeCount: scopedState.counters.valid,
  };
}
