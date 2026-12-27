import { ApiError, axiosInstance } from "@/lib/axios";
import { normalizeEvent, toNumber } from "@/lib/event-normalize";
import { fetchAllPages, mapInBatches } from "@/lib/fetch-pages";
import type { ApiResponse, PaginationMeta } from "@/types";
import type { EventItem } from "@/types/event";
import type { ApiEvent } from "@/types/public-event";
import type {
  AnalyticsRange,
  CheckInStatus,
  OrganizerAnalyticsData,
  OrganizerAnalyticsParams,
  OrganizerAttendeeItem,
  OrganizerAttendeesParams,
  OrganizerBookingItem,
  OrganizerEventsParams,
  OrganizerListResult,
} from "@/types/organizer";

interface ApiAttendee {
  ticketId: string;
  ticketNumber: string;
  ticketType?: string | null;
  ticketStatus: string;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  bookingStatus?: string | null;
  price: string;
  eventId: string;
}

interface ApiAttendeePage {
  data: ApiAttendee[];
  pagination: PaginationMeta;
}

interface ApiOverview {
  totalRevenue: number;
  ticketsSold: number;
  remainingCapacity: number;
}

interface ApiSales {
  daily: { date: string; tickets: number; revenue: number }[];
}

interface ApiBreakdown {
  ticketTypes: {
    ticketTypeName: string;
    ticketsSold: number;
    revenue: number;
    remainingQuantity: number;
  }[];
}

const CHECK_IN_STATUS: Record<string, CheckInStatus> = {
  VALID: "NOT_ARRIVED",
  USED: "CHECKED_IN",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
};

const RANGE_DAYS: Record<Exclude<AnalyticsRange, "all">, number> = {
  "7d": 7,
  "14d": 14,
  "30d": 30,
};

/** First day of the range as YYYY-MM-DD (UTC, like the API), or null for "all". */
function rangeStart(range: AnalyticsRange | undefined): string | null {
  if (!range || range === "all") return null;
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - (RANGE_DAYS[range] - 1));
  return start.toISOString().slice(0, 10);
}

async function getAnalyticsPart<T>(
  eventId: string,
  part: string,
  params?: Record<string, unknown>
): Promise<T> {
  const { data } = await axiosInstance.get<ApiResponse<T>>(
    `/analytics/events/${eventId}/${part}`,
    { params }
  );
  return data.data;
}

/**
 * Sold counts are only in the public event response, so they are known for
 * published, public events. Other events keep no ticket types.
 */
async function loadTicketTypes(event: EventItem): Promise<EventItem> {
  if (event.status !== "PUBLISHED" || event.visibility !== "PUBLIC") return event;
  try {
    const { data } = await axiosInstance.get<ApiResponse<ApiEvent>>(`/events/${event.id}`);
    return { ...event, ticketTypes: normalizeEvent(data.data).ticketTypes };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return event;
    throw error;
  }
}

/** All events of the signed-in organizer. */
async function getAllMyEvents(): Promise<EventItem[]> {
  return fetchAllPages(async (page, limit) => {
    const { data } = await axiosInstance.get<ApiResponse<EventItem[]>>("/events/my", {
      params: { page, limit },
    });
    return { rows: data.data ?? [], meta: data.meta };
  });
}

/** Reports are per event in the API, so "all events" is put together here. */
async function eventsForReport(eventId: string | undefined): Promise<EventItem[]> {
  const events = await getAllMyEvents();
  return events.filter((event) =>
    eventId
      ? event.id === eventId
      : ["PUBLISHED", "COMPLETED", "CANCELLED"].includes(event.status)
  );
}

export const organizerService = {
  /** `withSales` also loads ticket types, which hold the sold counts and prices. */
  async getMyEvents(
    params: OrganizerEventsParams = {}
  ): Promise<ApiResponse<EventItem[]>> {
    const { withSales, ...query } = params;
    const cleanParams = Object.fromEntries(
      Object.entries(query).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );
    const { data } = await axiosInstance.get<ApiResponse<EventItem[]>>(
      "/events/my",
      { params: cleanParams }
    );
    if (!withSales) return data;
    return { ...data, data: await mapInBatches(data.data ?? [], loadTicketTypes) };
  },

  /**
   * The organizer's organization, read from their events (there is no
   * organization endpoint yet). null when it is unknown or not unique.
   */
  async getOwnOrganizationId(): Promise<string | null> {
    const events = await getAllMyEvents();
    const ids = new Set(events.flatMap((event) => event.organization?.id ?? []));
    return ids.size === 1 ? [...ids][0] : null;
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

  /** Issued tickets of one event, or of all the organizer's events. */
  async getAttendees(
    params: OrganizerAttendeesParams = {}
  ): Promise<OrganizerListResult<OrganizerAttendeeItem>> {
    const events = await eventsForReport(params.eventId);
    const lists = await mapInBatches(events, async (event) => {
      const rows = await fetchAllPages(async (page, limit) => {
        const result = await getAnalyticsPart<ApiAttendeePage>(event.id, "attendees", {
          page,
          limit,
          ...(params.search ? { search: params.search } : {}),
        });
        return { rows: result.data, meta: result.pagination };
      });
      return rows.map(
        (row): OrganizerAttendeeItem => ({
          id: row.ticketId,
          ticketCode: row.ticketNumber,
          eventId: row.eventId,
          eventTitle: event.title,
          attendeeName: row.attendeeName ?? "Attendee",
          attendeeEmail: row.attendeeEmail ?? "",
          tierName: row.ticketType ?? "Ticket",
          pricePaid: toNumber(row.price) ?? 0,
          paymentStatus: row.bookingStatus === "CONFIRMED" ? "PAID" : (row.bookingStatus ?? "PAID"),
          checkInStatus: CHECK_IN_STATUS[row.ticketStatus] ?? "NOT_ARRIVED",
        })
      );
    });
    const items = lists.flat();
    return {
      items: params.status
        ? items.filter((item) => item.checkInStatus === params.status)
        : items,
      endpointPending: false,
    };
  },

  /**
   * Sales report of one event, or of all the organizer's events added together.
   * The range limits revenue, tickets sold and the sales chart. Capacity,
   * check-ins and the tier table are always for the whole event.
   */
  async getAnalytics(
    params: OrganizerAnalyticsParams = {}
  ): Promise<OrganizerAnalyticsData> {
    const events = await eventsForReport(params.eventId);
    const from = rangeStart(params.range);

    const reports = await mapInBatches(
      events,
      async (event) => {
        const [overview, sales, breakdown, used, issued] = await Promise.all([
          getAnalyticsPart<ApiOverview>(event.id, "overview"),
          getAnalyticsPart<ApiSales>(event.id, "sales"),
          getAnalyticsPart<ApiBreakdown>(event.id, "ticket-breakdown"),
          getAnalyticsPart<ApiAttendeePage>(event.id, "attendees", { limit: 1, ticketStatus: "USED" }),
          getAnalyticsPart<ApiAttendeePage>(event.id, "attendees", { limit: 1, ticketStatus: "VALID" }),
        ]);
        return {
          overview,
          sales: sales.daily.filter((day) => !from || day.date >= from),
          tiers: breakdown.ticketTypes,
          checkedIn: used.pagination.total,
          notArrived: issued.pagination.total,
        };
      },
      2
    );

    const days = new Map<string, { revenue: number; ticketsSold: number }>();
    const tiers = new Map<string, { revenue: number; ticketsSold: number; capacity: number }>();
    const summary = {
      totalRevenue: 0,
      ticketsSold: 0,
      totalCapacity: 0,
      checkedInCount: 0,
      checkInRate: 0,
      activeEvents: events.filter((event) => event.status === "PUBLISHED").length,
    };
    let admitted = 0;

    for (const report of reports) {
      for (const day of report.sales) {
        const sum = days.get(day.date) ?? { revenue: 0, ticketsSold: 0 };
        sum.revenue += day.revenue;
        sum.ticketsSold += day.tickets;
        days.set(day.date, sum);
        if (from) {
          summary.totalRevenue += day.revenue;
          summary.ticketsSold += day.tickets;
        }
      }
      for (const tier of report.tiers) {
        const sum = tiers.get(tier.ticketTypeName) ?? { revenue: 0, ticketsSold: 0, capacity: 0 };
        sum.revenue += tier.revenue;
        sum.ticketsSold += tier.ticketsSold;
        sum.capacity += tier.ticketsSold + tier.remainingQuantity;
        tiers.set(tier.ticketTypeName, sum);
      }
      if (!from) {
        summary.totalRevenue += report.overview.totalRevenue;
        summary.ticketsSold += report.overview.ticketsSold;
      }
      summary.totalCapacity +=
        report.overview.ticketsSold + report.overview.remainingCapacity;
      summary.checkedInCount += report.checkedIn;
      admitted += report.checkedIn + report.notArrived;
    }
    summary.checkInRate =
      admitted > 0 ? Math.round((summary.checkedInCount / admitted) * 100) : 0;

    return {
      summary,
      salesOverTime: [...days.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, sum]) => ({
          date,
          label: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          }),
          ...sum,
        })),
      revenueByTier: [...tiers.entries()].map(([tierName, sum]) => ({ tierName, ...sum })),
      endpointPending: false,
    };
  },
};
