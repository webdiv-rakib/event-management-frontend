import { ApiError, axiosInstance } from "@/lib/axios";
import { fetchAllPages } from "@/lib/fetch-pages";
import type { ApiResponse, User, UserStatus } from "@/types";
import type {
  AdminListResult,
  AdminRefundItem,
  AdminRefundStatusFilter,
  AdminStatsResult,
  AdminUsersParams,
  ModerationEventItem,
  ModerationStatusFilter,
  OrganizerAction,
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

interface ApiAdminStats {
  totalUsers: number;
  totalOrganizers: number;
  totalEvents: number;
  totalBookings: number;
  totalRevenue: number;
}

interface ApiOrganizer {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  ownedOrganizations: {
    name: string;
    status: "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED";
    deletedAt?: string | null;
  }[];
}

async function countRows(path: string, params: Record<string, string>): Promise<number> {
  const { data } = await axiosInstance.get<ApiResponse<unknown[]>>(path, {
    params: { ...params, limit: 1 },
  });
  return data.meta?.total ?? 0;
}

/** One status for the screen, from the account status and the organization status. */
function normalizeOrganizer(raw: ApiOrganizer): OrganizerApplication {
  const organization = raw.ownedOrganizations.find((item) => !item.deletedAt);
  let status: OrganizerApplicationStatus = "PENDING";
  if (raw.status === "BLOCKED" || organization?.status === "SUSPENDED") status = "BLOCKED";
  else if (organization?.status === "ACTIVE") status = "APPROVED";
  else if (organization?.status === "REJECTED") status = "REJECTED";
  return {
    id: raw.id,
    status,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    name: raw.name,
    email: raw.email,
    phone: raw.phone,
    organizationName: organization?.name ?? null,
  };
}

/** GET /refunds names the attendee `requestedBy`. */
type ApiRefund = AdminRefundItem & { requestedBy?: AdminRefundItem["requester"] };

export const adminService = {
  /** Platform KPIs from BE-07. 404 → zeroed stats with endpointPending. */
  async getStats(): Promise<AdminStatsResult> {
    try {
      const [{ data }, pendingOrganizers, pendingEvents] = await Promise.all([
        axiosInstance.get<ApiResponse<ApiAdminStats>>("/admin/stats"),
        countRows("/admin/organizers", { status: "PENDING" }),
        countRows("/events/my", { status: "PENDING_APPROVAL" }),
      ]);
      return {
        totalUsers: data.data?.totalUsers ?? 0,
        totalOrganizers: data.data?.totalOrganizers ?? 0,
        totalEvents: data.data?.totalEvents ?? 0,
        totalBookings: data.data?.totalBookings ?? 0,
        platformRevenue: data.data?.totalRevenue ?? 0,
        pendingOrganizers,
        pendingEvents,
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
      const rows = await fetchAllPages(async (page, limit) => {
        const { data } = await axiosInstance.get<ApiResponse<ApiOrganizer[]>>(
          "/admin/organizers",
          { params: { page, limit } }
        );
        return { rows: data.data ?? [], meta: data.meta };
      });
      const items = rows.map(normalizeOrganizer);
      return {
        items: filter === "ALL" ? items : items.filter((item) => item.status === filter),
        endpointPending: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Approve, block or unblock an organizer. */
  async updateOrganizerStatus(
    id: string,
    action: OrganizerAction,
  ): Promise<ApiResponse<ApiOrganizer>> {
    const { data } = await axiosInstance.patch<ApiResponse<ApiOrganizer>>(
      `/admin/organizers/${id}/${action}`,
    );
    return data;
  },

  /** Event moderation queue. For an admin, GET /events/my returns every event. */
  async getModerationEvents(
    filter: ModerationStatusFilter = "ALL",
  ): Promise<AdminListResult<ModerationEventItem>> {
    try {
      const items = await fetchAllPages(async (page, limit) => {
        const { data } = await axiosInstance.get<ApiResponse<ModerationEventItem[]>>(
          "/events/my",
          {
            params: cleanParams({
              status: filter === "ALL" ? undefined : filter,
              page,
              limit,
            }),
          },
        );
        return { rows: data.data ?? [], meta: data.meta };
      });
      return { items, endpointPending: false };
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        return { items: [], endpointPending: true };
      }
      throw error;
    }
  },

  /** Approve or reject an event. The organizer publishes it after approval. */
  async moderateEvent(
    id: string,
    action: "approve" | "reject",
    reason?: string,
  ): Promise<ApiResponse<ModerationEventItem>> {
    const { data } = await axiosInstance.patch<
      ApiResponse<ModerationEventItem>
    >(
      `/admin/events/${id}/${action}`,
      action === "reject" && reason?.trim() ? { reason: reason.trim() } : {},
    );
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
      const items = await fetchAllPages(async (page, limit) => {
        const { data } = await axiosInstance.get<ApiResponse<ApiRefund[]>>("/refunds", {
          params: cleanParams({
            status: filter === "ALL" ? undefined : filter,
            page,
            limit,
          }),
        });
        return { rows: data.data ?? [], meta: data.meta };
      });
      return {
        items: items.map((item) => ({ ...item, requester: item.requestedBy })),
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
        action: status === "APPROVED" ? "APPROVE" : "REJECT",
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
