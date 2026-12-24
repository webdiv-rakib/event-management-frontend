/**
 * Shared React hooks barrel module.
 */
export {
  ADMIN_QUERY_KEYS,
  useAdminOrganizers,
  useAdminRefunds,
  useAdminStats,
  useAdminUsers,
  useCheckRefundGatewayStatusMutation,
  useModerateEventMutation,
  useModerationEvents,
  useProcessRefundMutation,
  useReviewRefundMutation,
  useUpdateOrganizerStatusMutation,
  useUpdateUserStatusMutation,
} from "@/hooks/useAdmin";
export {
  useGenerateDescriptionMutation,
  useSummarizeFeedbackMutation,
} from "@/hooks/useAi";
export { useAuth } from "@/hooks/useAuth";
export {
  EVENT_QUERY_KEYS,
  useCreateEventMutation,
  useEventById,
  useEventCategories,
  useUpdateEventMutation,
} from "@/hooks/useEvents";
export { useEventSocket, useInventoryUpdate } from "@/hooks/useEventSocket";
export {
  PROMO_QUERY_KEYS,
  useCreatePromoMutation,
  useDeletePromoMutation,
  useOrganizerPromos,
  useUpdatePromoMutation,
} from "@/hooks/useOrganizerPromos";
export {
  ORGANIZER_QUERY_KEYS,
  useDeleteEventMutation,
  useMyEvents,
  useOrganizerAnalytics,
  useOrganizerAttendees,
  useOrganizerBookings,
  useUpdateEventStatusMutation,
} from "@/hooks/useOrganizer";
