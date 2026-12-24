import { Sparkles, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { AiFeedbackSummary } from "@/types/ai";

function SentimentBars({ summary }: { summary: AiFeedbackSummary }) {
  const sentiment = summary.sentiment;
  if (!sentiment) return null;

  if (typeof sentiment === "string") {
    return (
      <div>
        <p className="text-xs font-medium text-[#5C6370]">Overall sentiment</p>
        <Badge variant="info">{sentiment}</Badge>
      </div>
    );
  }

  const rows = [
    { label: "Positive", value: sentiment.positive },
    { label: "Neutral", value: sentiment.neutral },
    { label: "Negative", value: sentiment.negative },
  ].filter((row) => typeof row.value === "number");

  if (rows.length === 0 && !sentiment.label) return null;

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-[#5C6370]">Sentiment</p>
      {sentiment.label ? (
        <p className="mb-2">
          <Badge variant="info">{sentiment.label}</Badge>
        </p>
      ) : null}
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-2 text-xs">
            <span className="w-14 shrink-0 text-[#5C6370]">{row.label}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#E6E8EC]">
              <span
                className="block h-full rounded-full bg-[#E8194F]"
                style={{ width: `${Math.max(0, Math.min(100, row.value ?? 0))}%` }}
              />
            </span>
            <span className="w-10 shrink-0 text-right font-medium text-[#141826]">
              {row.value}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiFeedbackSummaryCard({
  summary,
}: {
  summary: AiFeedbackSummary;
}) {
  const hasRating =
    typeof summary.averageRating === "number" || summary.ratingSummary;

  return (
    <div className="es-card space-y-5 p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-[#141826]">
        <Sparkles className="h-5 w-5 text-[#E8194F]" />
        AI feedback summary
      </h2>

      {summary.summary ? (
        <p className="text-sm whitespace-pre-wrap text-[#353B47]">
          {summary.summary}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <SentimentBars summary={summary} />
        {hasRating ? (
          <div>
            <p className="mb-2 text-xs font-medium text-[#5C6370]">Ratings</p>
            {typeof summary.averageRating === "number" ? (
              <p className="flex items-center gap-1.5 text-lg font-semibold text-[#141826]">
                <Star className="h-5 w-5 fill-[#E8A400] text-[#E8A400]" />
                {summary.averageRating.toFixed(1)} / 5
                {typeof summary.totalReviews === "number" ? (
                  <span className="text-sm font-normal text-[#5C6370]">
                    ({summary.totalReviews} reviews)
                  </span>
                ) : null}
              </p>
            ) : null}
            {summary.ratingSummary ? (
              <p className="mt-1 text-sm text-[#353B47]">
                {summary.ratingSummary}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {summary.highlights.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-[#5C6370] uppercase">
            Highlights
          </p>
          <ul className="space-y-1.5">
            {summary.highlights.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-[#353B47]">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6635]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {summary.improvements.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-[#5C6370] uppercase">
            Suggested improvements
          </p>
          <ul className="space-y-1.5">
            {summary.improvements.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-[#353B47]">
                <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#E8194F]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!summary.summary &&
      summary.highlights.length === 0 &&
      summary.improvements.length === 0 ? (
        <p className="text-sm text-[#5C6370]">
          The AI summary came back empty for this event — try again after more
          attendees leave reviews.
        </p>
      ) : null}
    </div>
  );
}
