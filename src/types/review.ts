/**
 * Review types. The backend review API is not merged yet, so every shape here
 * is an assumption (see src/services/review.service.ts).
 */
export interface Review {
  id: string;
  /** Reviewer's reference, used only to recognise the user's own review. */
  userId: string | null;
  authorName: string;
  rating: number;
  /** Plain text. Always rendered as text, never as HTML. */
  comment: string;
  createdAt: string | null;
}

export interface ReviewSummary {
  average: number | null;
  count: number;
  /** Count per star (1-5). null unless the API provides it. */
  breakdown: Record<1 | 2 | 3 | 4 | 5, number> | null;
}

export interface ReviewsPage {
  summary: ReviewSummary;
  reviews: Review[];
  /** The signed-in user's own review for this event, if the API says so. */
  myReview: Review | null;
  page: number;
  totalPages: number;
}

export interface ApiReview {
  id?: string;
  userId?: string | null;
  isMine?: boolean;
  authorName?: string | null;
  user?: { id?: string | null; name?: string | null } | null;
  rating?: number | string;
  comment?: string | null;
  createdAt?: string | null;
}

export interface ApiReviewsData {
  reviews?: ApiReview[];
  averageRating?: number | string | null;
  average?: number | string | null;
  totalReviews?: number | string | null;
  count?: number | string | null;
  ratingBreakdown?: Record<string, number | string> | null;
  myReview?: ApiReview | null;
}

export interface SubmitReviewInput {
  rating: number;
  comment: string;
}
