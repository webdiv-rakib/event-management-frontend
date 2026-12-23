/**
 * Shared React hooks barrel module.
 */
export { useAuth } from "@/hooks/useAuth";
export {
  EVENT_QUERY_KEYS,
  useCreateEventMutation,
  useEventById,
  useEventCategories,
  useUpdateEventMutation,
} from "@/hooks/useEvents";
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
