/**
 * Where each area gets its data. Decided here and used by the services only:
 *   api  -> the area's API flag is "true": real requests
 *   demo -> API flag off, NEXT_PUBLIC_DEMO_DATA is "true": local demo data (src/demo)
 *   off  -> nothing: the existing empty states
 * Each area is decided on its own, so events can go live while bookings stay on demo.
 * Keep the process.env reads literal: Next inlines them at build time.
 */
export type DataSource = "api" | "demo" | "off";
export type DataArea = "events" | "booking";

function demoOn(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_DATA === "true";
}

export function eventsSource(): DataSource {
  if (process.env.NEXT_PUBLIC_EVENTS_API_ENABLED === "true") return "api";
  return demoOn() ? "demo" : "off";
}

export function bookingSource(): DataSource {
  if (process.env.NEXT_PUBLIC_BOOKING_API_ENABLED === "true") return "api";
  return demoOn() ? "demo" : "off";
}

export function sourceOf(area: DataArea): DataSource {
  return area === "events" ? eventsSource() : bookingSource();
}

/** True when the area has any data source, real or demo. Components use these. */
export const isEventsAvailable = (): boolean => eventsSource() !== "off";
export const isBookingAvailable = (): boolean => bookingSource() !== "off";

/** Demo QR values start with this, so they can never be mistaken for a signed ticket. */
export const DEMO_TOKEN_PREFIX = "DEMO-NOT-VALID:";
export const isDemoToken = (token: string | null | undefined): boolean =>
  typeof token === "string" && token.startsWith(DEMO_TOKEN_PREFIX);
