import { axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import { isEventsApiEnabled } from "@/services/public-event.service";
import type { ApiResponse } from "@/types";
import type {
  ApiReview,
  ApiReviewsData,
  Review,
  ReviewsPage,
  SubmitReviewInput,
} from "@/types/review";

export const REVIEWS_PAGE_SIZE = 5;

/**
 * ASSUMED ENDPOINTS (backend not merged; all paths live here only). Gated by
 * NEXT_PUBLIC_EVENTS_API_ENABLED: when it is off nothing is requested.
 *
 *   GET  /events/:id/reviews?page=&limit=
 *        -> ApiResponse<{ reviews: [{ id, userId, authorName | user.name, rating, comment, createdAt, isMine? }],
 *                         averageRating | average, totalReviews | count,
 *                         ratingBreakdown?: { "1": n, ... "5": n },   (optional: shown only if present)
 *                         myReview?: <same shape> }>      (myReview when a user is signed in and has reviewed)
 *           with `meta` = PaginationMeta ({ page, limit, total, totalPages })
 *   POST /events/:id/reviews  { rating: 1-5, comment }
 *        -> ApiResponse<review>. The server decides eligibility: 403 did not attend /
 *           event not ended, 409 already reviewed, 422 invalid. Its `message` is shown as-is.
 * Public read; the token (when present) is sent so `myReview` can be returned.
 */
const PATHS = {
  reviews: (eventId: string) => `/events/${eventId}/reviews`,
} as const;

function normalizeReview(raw: ApiReview): Review | null {
  const rating = toNumber(raw.rating);
  if (!raw.id || rating === null || rating < 1 || rating > 5) return null;
  const name = (raw.authorName ?? raw.user?.name ?? "").trim();
  return {
    id: raw.id,
    userId: raw.userId ?? raw.user?.id ?? (raw.isMine ? "me" : null),
    authorName: name || "Attendee",
    rating: Math.round(rating),
    comment: typeof raw.comment === "string" ? raw.comment : "",
    createdAt: raw.createdAt ?? null,
  };
}

export const reviewService = {
  async getReviews(eventId: string, page: number): Promise<ReviewsPage> {
    if (!isEventsApiEnabled()) {
      return {
        summary: { average: null, count: 0, breakdown: null },
        reviews: [],
        myReview: null,
        page,
        totalPages: 0,
      };
    }
    const { data } = await axiosInstance.get<ApiResponse<ApiReviewsData>>(
      PATHS.reviews(eventId),
      { params: { page, limit: REVIEWS_PAGE_SIZE } }
    );
    const body = data.data ?? {};
    const reviews = (body.reviews ?? [])
      .map(normalizeReview)
      .filter((r): r is Review => r !== null);
    const count = toNumber(body.totalReviews ?? body.count) ?? data.meta?.total ?? reviews.length;
    const average = toNumber(body.averageRating ?? body.average);
    let breakdown: ReviewsPage["summary"]["breakdown"] = null;
    if (body.ratingBreakdown) {
      const b = body.ratingBreakdown;
      breakdown = {
        1: toNumber(b["1"]) ?? 0,
        2: toNumber(b["2"]) ?? 0,
        3: toNumber(b["3"]) ?? 0,
        4: toNumber(b["4"]) ?? 0,
        5: toNumber(b["5"]) ?? 0,
      };
    }
    return {
      summary: { average: average !== null && count > 0 ? average : null, count, breakdown },
      reviews,
      myReview: body.myReview ? normalizeReview(body.myReview) : null,
      page: data.meta?.page ?? page,
      totalPages: data.meta?.totalPages ?? (reviews.length > 0 ? 1 : 0),
    };
  },

  async submitReview(eventId: string, input: SubmitReviewInput): Promise<void> {
    await axiosInstance.post(PATHS.reviews(eventId), {
      rating: input.rating,
      comment: input.comment,
    });
  },
};
