"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";

export type PromoStatus = "idle" | "checking" | "applied" | "error";

interface PromoBoxProps {
  idPrefix: string;
  status: PromoStatus;
  appliedCode: string | null;
  /** Error text, or the success note (e.g. "HEXA10 applied"). */
  message: string | null;
  disabled?: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
}

export function PromoBox({
  idPrefix,
  status,
  appliedCode,
  message,
  disabled,
  onApply,
  onRemove,
}: PromoBoxProps) {
  const [text, setText] = useState("");
  const inputId = `${idPrefix}-promo`;
  const messageId = `${idPrefix}-promo-msg`;
  const applied = status === "applied" && Boolean(appliedCode);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = text.trim().toUpperCase();
    if (!code || disabled || status === "checking") return;
    onApply(code);
  };

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
        Promo code
      </label>
      <form onSubmit={submit} className="flex gap-2">
        <input
          id={inputId}
          value={applied ? (appliedCode ?? "") : text}
          readOnly={applied}
          disabled={disabled && !applied}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          aria-invalid={status === "error"}
          aria-describedby={message ? messageId : undefined}
          placeholder="Enter code"
          className="es-input min-w-0 uppercase placeholder:normal-case"
        />
        {applied ? (
          <button type="button" onClick={onRemove} disabled={disabled} className="es-btn">
            Remove
          </button>
        ) : (
          <button
            type="submit"
            disabled={disabled || status === "checking" || text.trim() === ""}
            className="es-btn"
          >
            {status === "checking" ? "Checking…" : "Apply"}
          </button>
        )}
      </form>
      <div id={messageId} aria-live="polite" className="min-h-0">
        {status === "error" && message && (
          <p className="mt-1.5 text-xs text-(--es-danger-text)">{message}</p>
        )}
        {applied && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-(--es-success-text)">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {message ?? `${appliedCode} applied`}
          </p>
        )}
      </div>
    </div>
  );
}
