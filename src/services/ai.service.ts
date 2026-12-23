import { axiosInstance } from "@/lib/axios";
import type { ApiResponse } from "@/types";
import type {
  AiFeedbackSummary,
  GenerateDescriptionInput,
} from "@/types/ai";

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

/**
 * BE-20 AI endpoints. Errors (incl. 404 not-landed and 429 rate-limit)
 * propagate as ApiError so callers can render graceful fallbacks.
 */
export const aiService = {
  /** POST /ai/generate-description → generated description text. */
  async generateDescription(input: GenerateDescriptionInput): Promise<string> {
    const { data } = await axiosInstance.post<
      ApiResponse<{ description?: string; text?: string; generatedDescription?: string }>
    >("/ai/generate-description", {
      title: input.title.trim(),
      category: input.category || undefined,
      categoryId: input.categoryId || undefined,
      format: input.format || undefined,
    });
    const description =
      data.data?.description ??
      data.data?.generatedDescription ??
      data.data?.text ??
      "";
    if (!description.trim()) {
      throw new Error("AI returned an empty description. Please try again.");
    }
    return description;
  },

  /** POST /ai/summarize-feedback/:eventId → normalized summary card data. */
  async summarizeFeedback(eventId: string): Promise<AiFeedbackSummary> {
    const { data } = await axiosInstance.post<
      ApiResponse<Record<string, unknown>>
    >(`/ai/summarize-feedback/${eventId}`, {});
    const raw = data.data ?? {};
    return {
      eventId: (raw.eventId as string | undefined) ?? eventId,
      summary: (raw.summary as string | undefined) ?? null,
      sentiment: (raw.sentiment as AiFeedbackSummary["sentiment"]) ?? null,
      averageRating:
        typeof raw.averageRating === "number" ? raw.averageRating : null,
      ratingSummary:
        typeof raw.ratingSummary === "string" ? raw.ratingSummary : null,
      totalReviews:
        typeof raw.totalReviews === "number" ? raw.totalReviews : null,
      highlights: toStringList(raw.highlights),
      improvements: toStringList(raw.improvements).length
        ? toStringList(raw.improvements)
        : toStringList(raw.actionItems),
    };
  },
};
