/**
 * API service modules barrel.
 * Feature services built on the centralized Axios client (`@/lib/axios`).
 */
export { authService } from "@/services/auth.service";
export {
  DEFAULT_EVENT_CATEGORIES,
  eventService,
} from "@/services/event.service";
export { organizerService } from "@/services/organizer.service";
