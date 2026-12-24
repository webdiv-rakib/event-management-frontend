import { ApiError, axiosInstance } from "@/lib/axios";
import type { ApiResponse, User, UserStatus } from "@/types";
import type {
  AdminListResult,
  AdminRefundItem,
  AdminRefundStatusFilter,
  AdminStatsResult,
  AdminUsersParams,
  ModerationEventItem,
  ModerationStatusFilter,
  OrganizerApplication,
  OrganizerApplicationStatus,
  OrganizerStatusFilter,
} from "@/types/admin";

const EMPTY_STATS: AdminStatsResult = {
  totalUsers: 0,
  totalOrganizers: 0,
  totalEvents: 0,
  totalBookings: 0,
  platformRevenue: 0,
  endpointPending: true,
};

function cleanParams(params: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );
}

export const adminService = {
  /** Platform KPIs from BE-07. 404 → zeroed stats with endpointPending. */
  async getStats(): Promise<AdminStatsResult> {
    try {
      const { data } = await axiosInstance.get<
        ApiResponse<Omit<AdminStatsResult, "endpointPending">>
      >("/admin/stats");
      return {
        totalUsers: data.data?.totalUsers ?? 0,
        totalOrganizers: data.data?.totalOrganizers ?? 0,
        totalEvents: data.data?.totalEvents ?? 0,
        totalBookings: data.data?.totalBookings ?? 0,
        platformRevenue: data.data?.platformRevenue ?? 0,
        pendingOrganizers: data.data?.pendingOrganizers,
        pendingEvents: data.data?.pendingEvents,
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return EMPTY_STATS;
      }
      throw error;
    }
  },

  /** Organizer approval queue from BE-07. 404 → endpointPending. */
  async getOrganizers(
    filter: OrganizerStatusFilter = "ALL",
  ): Promise<AdminListResult<OrganizerApplication>> {
    try {
      const { data } = await axiosInstance.get<
        ApiResponse<OrganizerApplication[]>
      >("/admin/organizers", {
        params: cleanParams({
          status: filter === "ALL" ? undefined : filter,
        }),
      });
      return {
        items: Array.isArray(data.data) ? data.data : [],
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Approve / reject / block an organizer application (BE-07). */
  async updateOrganizerStatus(
    id: string,
    status: OrganizerApplicationStatus,
  ): Promise<ApiResponse<OrganizerApplication>> {
    const { data } = await axiosInstance.patch<
      ApiResponse<OrganizerApplication>
    >(`/admin/organizers/${id}/status`, { status });
    return data;
  },

  /** Event moderation queue from BE-07. 404 → endpointPending. */
  async getModerationEvents(
    filter: ModerationStatusFilter = "ALL",
  ): Promise<AdminListResult<ModerationEventItem>> {
    try {
      const { data } = await axiosInstance.get<
        ApiResponse<ModerationEventItem[]>
      >("/admin/events", {
        params: cleanParams({
          status: filter === "ALL" ? undefined : filter,
        }),
      });
      return {
        items: Array.isArray(data.data) ? data.data : [],
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Approve (PUBLISHED) or reject (REJECTED, optional reason) an event. */
  async moderateEvent(
    id: string,
    status: "PUBLISHED" | "REJECTED",
    rejectionReason?: string,
  ): Promise<ApiResponse<ModerationEventItem>> {
    const { data } = await axiosInstance.patch<
      ApiResponse<ModerationEventItem>
    >(`/admin/events/${id}/status`, {
      status,
      ...(rejectionReason?.trim()
        ? { rejectionReason: rejectionReason.trim() }
        : {}),
    });
    return data;
  },

  /** User management list (existing starter endpoint). */
  async getUsers(
    params: AdminUsersParams = {},
  ): Promise<ApiResponse<User[]>> {
    const { data } = await axiosInstance.get<ApiResponse<User[]>>("/users", {
      params: cleanParams({
        search: params.search?.trim() || undefined,
        role: params.role || undefined,
        limit: params.limit ?? 50,
      }),
    });
    return data;
  },

  /** Block/activate a user (existing starter endpoint). */
  async updateUserStatus(
    id: string,
    status: UserStatus,
  ): Promise<ApiResponse<User>> {
    const { data } = await axiosInstance.patch<ApiResponse<User>>(
      `/users/${id}/status`,
      { status },
    );
    return data;
  },

  /** Refund requests queue (backend `GET /refunds`). 404 → endpointPending. */
  async getRefunds(
    filter: AdminRefundStatusFilter = "ALL",
  ): Promise<AdminListResult<AdminRefundItem>> {
    try {
      const { data } = await axiosInstance.get<ApiResponse<AdminRefundItem[]>>(
        "/refunds",
        {
          params: cleanParams({
            status: filter === "ALL" ? undefined : filter,
          }),
        },
      );
      return {
        items: Array.isArray(data.data) ? data.data : [],
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Approve or reject a refund request (`PATCH /refunds/:id/review`). */
  async reviewRefund(
    id: string,
    status: "APPROVED" | "REJECTED",
    adminNote?: string,
  ): Promise<ApiResponse<AdminRefundItem>> {
    const { data } = await axiosInstance.patch<ApiResponse<AdminRefundItem>>(
      `/refunds/${id}/review`,
      {
        status,
        ...(adminNote?.trim() ? { adminNote: adminNote.trim() } : {}),
      },
    );
    return data;
  },

  /** Initiate gateway refund (`POST /refunds/:id/process`). */
  async processRefund(id: string): Promise<ApiResponse<AdminRefundItem>> {
    const { data } = await axiosInstance.post<ApiResponse<AdminRefundItem>>(
      `/refunds/${id}/process`,
    );
    return data;
  },

  /** Check gateway refund status (`GET /refunds/:id/gateway-status`). */
  async checkRefundGatewayStatus(
    id: string,
  ): Promise<ApiResponse<AdminRefundItem>> {
    const { data } = await axiosInstance.get<ApiResponse<AdminRefundItem>>(
      `/refunds/${id}/gateway-status`,
    );
    return data;
  },
};
