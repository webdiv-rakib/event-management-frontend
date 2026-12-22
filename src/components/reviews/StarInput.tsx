"use client";

import { useId } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/format";

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  error?: string;
  disabled?: boolean;
}

const LABELS = ["Terrible", "Poor", "Okay", "Good", "Excellent"];

/**
 * Native radio group (arrow keys move and select, Tab enters/leaves the group).
 * Each radio has a text label; the stars are the visual for it.
 */
export function StarInput({ value, onChange, error, disabled }: StarInputProps) {
  const name = useId();
  const errorId = `${name}-error`;
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">Your rating</legend>
      <div className="flex items-center gap-1" aria-describedby={error ? errorId : undefined}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="relative cursor-pointer rounded-md p-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--es-primary)"
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
            />
            <span className="sr-only">{`${n} ${n === 1 ? "star" : "stars"}, ${LABELS[n - 1]}`}</span>
            <Star
              aria-hidden="true"
              width={30}
              height={30}
              className={cn(
                n <= value
                  ? "fill-(--es-amber-bar) text-(--es-amber-bar)"
                  : "text-(--es-border-btn) hover:text-(--es-amber-bar)"
              )}
            />
          </label>
        ))}
        <span aria-hidden="true" className="ml-2 text-sm text-(--es-muted)">
          {value > 0 ? LABELS[value - 1] : "Choose 1 to 5 stars"}
        </span>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-(--es-danger-text)">
          {error}
        </p>
      )}
    </fieldset>
  );
}
