import type { EventStatus } from "@/types/event";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUND_REQUESTED"
  | "REFUNDED";

export type CheckInStatus =
  | "CHECKED_IN"
  | "NOT_ARRIVED"
  | "CANCELLED"
  | "REFUNDED";

export interface OrganizerEventsParams {
  page?: number;
  limit?: number;
  status?: EventStatus;
  search?: string;
  sortBy?: "title" | "startAt" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
  /** Also load ticket types (sold counts, prices). One extra request per event. */
  withSales?: boolean;
}

export interface OrganizerBookingItem {
  id: string;
  bookingNumber: string;
  eventId: string;
  eventTitle: string;
  attendeeName: string;
  attendeeEmail: string;
  tierSummary: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  status: BookingStatus;
  paymentStatus?: string;
  createdAt: string;
}

export interface OrganizerAttendeeItem {
  id: string;
  ticketCode: string;
  eventId: string;
  eventTitle: string;
  attendeeName: string;
  attendeeEmail: string;
  tierName: string;
  pricePaid: number;
  paymentStatus: string;
  checkInStatus: CheckInStatus;
  checkedInAt?: string | null;
  gate?: string | null;
}

export interface OrganizerAttendeesParams {
  eventId?: string;
  search?: string;
  status?: CheckInStatus;
}

export interface OrganizerListResult<T> {
  items: T[];
  endpointPending: boolean;
}

export type AnalyticsRange = "7d" | "14d" | "30d" | "all";

export interface SalesOverTimePoint {
  date: string;
  label: string;
  revenue: number;
  ticketsSold: number;
}

export interface TierRevenuePoint {
  tierName: string;
  revenue: number;
  ticketsSold: number;
  capacity: number;
}

export interface OrganizerAnalyticsSummary {
  totalRevenue: number;
  ticketsSold: number;
  totalCapacity: number;
  checkedInCount: number;
  checkInRate: number;
  activeEvents: number;
}

export interface OrganizerAnalyticsData {
  summary: OrganizerAnalyticsSummary;
  salesOverTime: SalesOverTimePoint[];
  revenueByTier: TierRevenuePoint[];
  endpointPending: boolean;
}

export interface OrganizerAnalyticsParams {
  eventId?: string;
  range?: AnalyticsRange;
}
