/** Inputs for POST /ai/generate-description (BE-20). */
export interface GenerateDescriptionInput {
  title: string;
  category?: string | null;
  categoryId?: string | null;
  format?: string | null;
}

export interface AiSentiment {
  positive?: number | null;
  neutral?: number | null;
  negative?: number | null;
  label?: string | null;
}

/** Normalized POST /ai/summarize-feedback/:eventId response (BE-20). */
export interface AiFeedbackSummary {
  eventId?: string | null;
  summary?: string | null;
  sentiment?: AiSentiment | string | null;
  averageRating?: number | null;
  ratingSummary?: string | null;
  totalReviews?: number | null;
  highlights: string[];
  improvements: string[];
}
