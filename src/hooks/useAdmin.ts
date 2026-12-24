"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@/services/admin.service";
import type { UserStatus } from "@/types";
import type {
  AdminRefundStatusFilter,
  AdminUsersParams,
  ModerationStatusFilter,
  OrganizerApplicationStatus,
  OrganizerStatusFilter,
} from "@/types/admin";

export const ADMIN_QUERY_KEYS = {
  all: ["admin"] as const,
  stats: () => [...ADMIN_QUERY_KEYS.all, "stats"] as const,
  organizers: (filter: OrganizerStatusFilter) =>
    [...ADMIN_QUERY_KEYS.all, "organizers", filter] as const,
  moderationEvents: (filter: ModerationStatusFilter) =>
    [...ADMIN_QUERY_KEYS.all, "events", filter] as const,
  refunds: (filter: AdminRefundStatusFilter) =>
    [...ADMIN_QUERY_KEYS.all, "refunds", filter] as const,
  users: (params: AdminUsersParams) =>
    [...ADMIN_QUERY_KEYS.all, "users", params] as const,
};

export function useAdminStats() {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.stats(),
    queryFn: () => adminService.getStats(),
  });
}

export function useAdminOrganizers(filter: OrganizerStatusFilter = "ALL") {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.organizers(filter),
    queryFn: () => adminService.getOrganizers(filter),
  });
}

export function useModerationEvents(filter: ModerationStatusFilter = "ALL") {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.moderationEvents(filter),
    queryFn: () => adminService.getModerationEvents(filter),
  });
}

export function useAdminUsers(params: AdminUsersParams = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.users(params),
    queryFn: () => adminService.getUsers(params),
  });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      adminService.updateUserStatus(id, status),
    onSuccess: () => {
      // Broad invalidation: user lists are keyed by their search/role params.
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}

export function useUpdateOrganizerStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: OrganizerApplicationStatus;
    }) => adminService.updateOrganizerStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}

export function useAdminRefunds(filter: AdminRefundStatusFilter = "ALL") {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.refunds(filter),
    queryFn: () => adminService.getRefunds(filter),
  });
}

export function useReviewRefundMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      adminNote,
    }: {
      id: string;
      status: "APPROVED" | "REJECTED";
      adminNote?: string;
    }) => adminService.reviewRefund(id, status, adminNote),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}

export function useProcessRefundMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.processRefund(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}

export function useCheckRefundGatewayStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.checkRefundGatewayStatus(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}

export function useModerateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      rejectionReason,
    }: {
      id: string;
      status: "PUBLISHED" | "REJECTED";
      rejectionReason?: string;
    }) => adminService.moderateEvent(id, status, rejectionReason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.all });
    },
  });
}
