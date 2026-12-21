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
