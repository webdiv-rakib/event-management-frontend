"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

interface DebouncedInputProps {
  id: string;
  label: string;
  /** Value currently committed to the URL. */
  value: string;
  onCommit: (value: string) => void;
  type?: "search" | "text" | "number";
  placeholder?: string;
  icon?: ReactNode;
  delay?: number;
  className?: string;
  inputClassName?: string;
  min?: number;
}

/**
 * Text input that commits to the URL after a pause. The URL stays the source of
 * truth: external changes (back/forward, chip removal, clear) update the text.
 */
export function DebouncedInput({
  id,
  label,
  value,
  onCommit,
  type = "text",
  placeholder,
  icon,
  delay = 400,
  className,
  inputClassName,
  min,
}: DebouncedInputProps) {
  const [text, setText] = useState(value);
  const [committed, setCommitted] = useState(value);
  const [seenUrlValue, setSeenUrlValue] = useState(value);

  // Adopt URL changes that did not come from this input.
  if (value !== seenUrlValue) {
    setSeenUrlValue(value);
    if (value !== committed) {
      setCommitted(value);
      setText(value);
    }
  }

  useEffect(() => {
    const normalized = text.trim();
    if (normalized === committed) return;
    const timer = setTimeout(() => {
      setCommitted(normalized);
      onCommit(normalized);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, committed, delay, onCommit]);

  const commitNow = () => {
    const normalized = text.trim();
    if (normalized !== committed) {
      setCommitted(normalized);
      onCommit(normalized);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {icon && (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--es-subtle)">
          {icon}
        </span>
      )}
      <input
        id={id}
        type={type}
        inputMode={type === "number" ? "numeric" : undefined}
        min={min}
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onBlur={commitNow}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitNow();
          }
        }}
        className={cn("es-input", icon ? "pl-9" : "", inputClassName)}
      />
    </div>
  );
}
