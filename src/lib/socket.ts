import { io, type Socket } from "socket.io-client";
import { API_ORIGIN, getAccessToken } from "@/lib/axios";

/**
 * Shared Socket.IO singleton (BE-17), reference-counted so multiple hooks
 * share one connection and the last unmount disconnects it.
 *
 * URL: NEXT_PUBLIC_SOCKET_URL, falling back to the API origin
 * (NEXT_PUBLIC_API_URL without its `/api/v<N>` suffix).
 */
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL?.replace(/\/+$/, "") || API_ORIGIN;

let socket: Socket | null = null;
let refCount = 0;

export function acquireSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      auth: { token: getAccessToken() ?? undefined },
    });
  }
  refCount += 1;
  return socket;
}

export function releaseSocket(): void {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && socket) {
    socket.disconnect();
    socket = null;
  }
}
