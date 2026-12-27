import { Sparkles, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { AiFeedbackSummary } from "@/types/ai";

function SentimentBars({ summary }: { summary: AiFeedbackSummary }) {
  const sentiment = summary.sentiment;
  if (!sentiment) return null;

  if (typeof sentiment === "string") {
    return (
      <div>
        <p className="text-xs font-medium text-(--es-muted)">Overall sentiment</p>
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
      <p className="mb-2 text-xs font-medium text-(--es-muted)">Sentiment</p>
      {sentiment.label ? (
        <p className="mb-2">
          <Badge variant="info">{sentiment.label}</Badge>
        </p>
      ) : null}
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-2 text-xs">
            <span className="w-14 shrink-0 text-(--es-muted)">{row.label}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-(--es-border)">
              <span
                className="block h-full rounded-full bg-(--es-primary)"
                style={{ width: `${Math.max(0, Math.min(100, row.value ?? 0))}%` }}
              />
            </span>
            <span className="w-10 shrink-0 text-right font-medium text-(--es-ink)">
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
      <h2 className="flex items-center gap-2 text-base font-semibold text-(--es-ink)">
        <Sparkles className="h-5 w-5 text-(--es-primary)" />
        AI feedback summary
      </h2>

      {summary.summary ? (
        <p className="text-sm whitespace-pre-wrap text-(--es-label)">
          {summary.summary}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <SentimentBars summary={summary} />
        {hasRating ? (
          <div>
            <p className="mb-2 text-xs font-medium text-(--es-muted)">Ratings</p>
            {typeof summary.averageRating === "number" ? (
              <p className="flex items-center gap-1.5 text-lg font-semibold text-(--es-ink)">
                <Star className="h-5 w-5 fill-[#E8A400] text-[#E8A400]" />
                {summary.averageRating.toFixed(1)} / 5
                {typeof summary.totalReviews === "number" ? (
                  <span className="text-sm font-normal text-(--es-muted)">
                    ({summary.totalReviews} reviews)
                  </span>
                ) : null}
              </p>
            ) : null}
            {summary.ratingSummary ? (
              <p className="mt-1 text-sm text-(--es-label)">
                {summary.ratingSummary}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {summary.highlights.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-(--es-muted) uppercase">
            Highlights
          </p>
          <ul className="space-y-1.5">
            {summary.highlights.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-(--es-label)">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-(--es-success-text)" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {summary.improvements.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-(--es-muted) uppercase">
            Suggested improvements
          </p>
          <ul className="space-y-1.5">
            {summary.improvements.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-(--es-label)">
                <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-(--es-primary)" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!summary.summary &&
      summary.highlights.length === 0 &&
      summary.improvements.length === 0 ? (
        <p className="text-sm text-(--es-muted)">
          The AI summary came back empty for this event — try again after more
          attendees leave reviews.
        </p>
      ) : null}
    </div>
  );
}
