import { ApiError, axiosInstance } from "@/lib/axios";
import { toNumber } from "@/lib/event-normalize";
import { eventsSource } from "@/lib/data-mode";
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
 * The backend has no review endpoints yet. Until it does, a 404 is shown as
 * "no reviews". Expected contract, gated by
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

/** Turns the raw reviews payload (API or demo) into display data. */
function parseReviews(
  body: ApiReviewsData,
  meta: { page?: number; total?: number; totalPages?: number } | undefined,
  page: number
): ReviewsPage {
  const reviews = (body.reviews ?? [])
    .map(normalizeReview)
    .filter((r): r is Review => r !== null);
  const count = toNumber(body.totalReviews ?? body.count) ?? meta?.total ?? reviews.length;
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
    page: meta?.page ?? page,
    totalPages: meta?.totalPages ?? (reviews.length > 0 ? 1 : 0),
  };
}

export const reviewService = {
  async getReviews(eventId: string, page: number): Promise<ReviewsPage> {
    const source = eventsSource();
    if (source === "demo") {
      const { data, meta } = (await import("@/demo/api")).getReviews(eventId, page, REVIEWS_PAGE_SIZE);
      return parseReviews(data, meta, page);
    }
    const empty: ReviewsPage = {
      summary: { average: null, count: 0, breakdown: null },
      reviews: [],
      myReview: null,
      page,
      totalPages: 0,
    };
    if (source === "off") return empty;
    try {
      const { data } = await axiosInstance.get<ApiResponse<ApiReviewsData>>(
        PATHS.reviews(eventId),
        { params: { page, limit: REVIEWS_PAGE_SIZE } }
      );
      return parseReviews(data.data ?? {}, data.meta, page);
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return empty;
      throw error;
    }
  },

  async submitReview(eventId: string, input: SubmitReviewInput): Promise<void> {
    if (eventsSource() === "demo") {
      await (await import("@/demo/api")).submitReview(eventId, input);
      return;
    }
    try {
      await axiosInstance.post(PATHS.reviews(eventId), {
        rating: input.rating,
        comment: input.comment,
      });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        throw new ApiError(404, "Reviews are not available yet.");
      }
      throw error;
    }
  },
};
