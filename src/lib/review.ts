import { z } from "zod";
import { EVENT_TIME_ZONE } from "@/lib/event-format";

export const REVIEW_COMMENT_MIN = 5;
export const REVIEW_COMMENT_MAX = 1000;

export const reviewSchema = z.object({
  rating: z
    .number({ message: "Please choose a star rating." })
    .int()
    .min(1, "Please choose a star rating.")
    .max(5, "Please choose a star rating."),
  comment: z
    .string()
    .trim()
    .min(REVIEW_COMMENT_MIN, `Please write at least ${REVIEW_COMMENT_MIN} characters.`)
    .max(REVIEW_COMMENT_MAX, `Keep your review under ${REVIEW_COMMENT_MAX} characters.`),
});
export type ReviewFormValues = z.infer<typeof reviewSchema>;

export function formatReviewDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: EVENT_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
