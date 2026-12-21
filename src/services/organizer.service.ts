import { ApiError, axiosInstance } from "@/lib/axios";
import type { ApiResponse } from "@/types";
import type { EventItem } from "@/types/event";
import type {
  OrganizerAttendeeItem,
  OrganizerAttendeesParams,
  OrganizerBookingItem,
  OrganizerEventsParams,
  OrganizerListResult,
} from "@/types/organizer";

export const organizerService = {
  async getMyEvents(
    params: OrganizerEventsParams = {}
  ): Promise<ApiResponse<EventItem[]>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );
    const { data } = await axiosInstance.get<ApiResponse<EventItem[]>>(
      "/events/my",
      { params: cleanParams }
    );
    return data;
  },

  async deleteEvent(id: string): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.delete<ApiResponse<null>>(
      `/events/${id}`
    );
    return data;
  },

  async updateEventStatus(
    id: string,
    status: "DRAFT" | "PUBLISHED" | "CANCELLED"
  ): Promise<ApiResponse<EventItem>> {
    const { data } = await axiosInstance.patch<ApiResponse<EventItem>>(
      `/events/${id}`,
      { status }
    );
    return data;
  },

  /**
   * Fetches organizer bookings from BE-10/BE-18.
   * Gracefully returns endpointPending=true on 404 before backend route lands.
   */
  async getBookings(
    eventId?: string
  ): Promise<OrganizerListResult<OrganizerBookingItem>> {
    try {
      const { data } = await axiosInstance.get<
        ApiResponse<OrganizerBookingItem[]>
      >("/organizer/bookings", {
        params: eventId ? { eventId } : undefined,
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

  /**
   * Fetches organizer attendees from BE-18.
   * Gracefully returns endpointPending=true on 404 before backend route lands.
   */
  async getAttendees(
    params: OrganizerAttendeesParams = {}
  ): Promise<OrganizerListResult<OrganizerAttendeeItem>> {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      );
      const { data } = await axiosInstance.get<
        ApiResponse<OrganizerAttendeeItem[]>
      >("/organizer/attendees", { params: cleanParams });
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
};
