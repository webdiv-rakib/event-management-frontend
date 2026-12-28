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

export interface AiChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatSuggestedEvent {
  id: string;
  title: string;
  categoryName: string;
  categorySlug: string;
  format: string;
  city: string | null;
  venueName: string | null;
  startAt: string;
  minPrice: number | null;
  bannerUrl: string | null;
  availableSeats: number | null;
}

export interface AiChatQuickAction {
  label: string;
  href: string;
}

export interface AiChatRequest {
  message: string;
  history?: AiChatHistoryItem[];
  currentPath?: string;
}

export interface AiChatResponse {
  reply: string;
  role: string;
  source: "ai" | "fallback";
  suggestedEvents: AiChatSuggestedEvent[];
  quickActions: AiChatQuickAction[];
  availableCategories: string[];
  availableCities: string[];
}
