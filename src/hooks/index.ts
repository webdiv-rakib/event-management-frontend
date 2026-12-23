/**
 * Shared React hooks barrel module.
 */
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
export {
  ORGANIZER_QUERY_KEYS,
  useDeleteEventMutation,
  useMyEvents,
  useOrganizerAnalytics,
  useOrganizerAttendees,
  useOrganizerBookings,
  useUpdateEventStatusMutation,
} from "@/hooks/useOrganizer";
