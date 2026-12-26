import type { EventItem } from "@/types/event";
import type { Role, UserStatus } from "@/types";

/** Platform KPI snapshot from BE-07 (`GET /admin/stats`). */
export interface AdminStats {
  totalUsers: number;
  totalOrganizers: number;
  totalEvents: number;
  totalBookings: number;
  platformRevenue: number;
  pendingOrganizers?: number;
  pendingEvents?: number;
}

export interface AdminStatsResult extends AdminStats {
  /** True when the BE-07 endpoint returned 404 (route not landed yet). */
  endpointPending: boolean;
}

export interface AdminListResult<T> {
  items: T[];
  endpointPending: boolean;
}

export type OrganizerApplicationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "BLOCKED";

/** Path segment of `PATCH /admin/organizers/:id/<action>`. */
export type OrganizerAction = "approve" | "block" | "unblock";

export type OrganizerStatusFilter = OrganizerApplicationStatus | "ALL";

/** One organizer application row from BE-07 (`GET /admin/organizers`). */
export interface OrganizerApplication {
  id: string;
  userId?: string | null;
  status: OrganizerApplicationStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  organizationName?: string | null;
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  organizerProfile?: {
    organizationName?: string | null;
    phone?: string | null;
  } | null;
}

export type ModerationStatusFilter = "ALL" | "PENDING_APPROVAL" | "APPROVED" | "PUBLISHED" | "REJECTED";

/** Event row in the moderation queue (BE-07 `GET /admin/events`). */
export interface ModerationEventItem extends EventItem {
  rejectionReason?: string | null;
}

export interface AdminUsersParams {
  search?: string;
  role?: Role | "";
  limit?: number;
}

export type AdminRefundStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export type AdminRefundStatusFilter = AdminRefundStatus | "ALL";

/** Refund request row from backend (`GET /refunds`). */
export interface AdminRefundItem {
  id: string;
  bookingId?: string | null;
  paymentId?: string | null;
  amount: number | string;
  currency?: string | null;
  reason?: string | null;
  status: AdminRefundStatus;
  adminNote?: string | null;
  gatewayRefundId?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
  } | null;
  requester?: {
    id?: string;
    name?: string | null;
    email?: string | null;
  } | null;
  booking?: {
    id?: string;
    bookingNumber?: string | null;
    event?: {
      id?: string;
      title?: string | null;
    } | null;
  } | null;
}

export type { UserStatus };
