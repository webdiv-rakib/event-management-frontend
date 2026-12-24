"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useGenerateDescriptionMutation } from "@/hooks/useAi";
import { ApiError } from "@/lib/axios";

interface AiDescriptionGeneratorProps {
  title?: string;
  categoryName?: string;
  format?: string;
  currentDescription?: string;
  onUse: (description: string) => void;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 429) {
      return "AI is rate-limited right now — wait a moment and retry, or write the description manually.";
    }
    if (error.statusCode === 404) {
      return "AI endpoint (BE-20) isn't available yet — write the description manually below.";
    }
  }
  return error instanceof Error ? error.message : "Generation failed. Please try again.";
}

/**
 * "Generate with AI" for wizard Step 1. The draft is only ever previewed —
 * it replaces the description field when the organizer explicitly clicks
 * "Use this description" (with a warning when text already exists).
 */
export function AiDescriptionGenerator({
  title,
  categoryName,
  format,
  currentDescription,
  onUse,
}: AiDescriptionGeneratorProps) {
  const [generated, setGenerated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = useGenerateDescriptionMutation();

  const generate = () => {
    if (!title?.trim()) {
      setError("Add an event title first so AI has something to work with.");
      return;
    }
    setError(null);
    mutation.mutate(
      { title, category: categoryName || null, format: format || null },
      {
        onSuccess: (description) => setGenerated(description),
        onError: (err) => setError(errorMessage(err)),
      },
    );
  };

  const useGenerated = () => {
    if (!generated) return;
    onUse(generated);
    setGenerated(null);
    toast.success("AI description inserted — review it before saving");
  };

  const hasExisting = Boolean(currentDescription?.trim());

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generate}
          disabled={mutation.isPending}
          className="es-btn es-btn-sm border border-[#E1E4E8] bg-white text-[#141826] hover:border-[#E8194F] disabled:opacity-50"
        >
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#E8194F]" />
          ) : (
            <Sparkles className="h-4 w-4 text-[#E8194F]" />
          )}
          {mutation.isPending ? "Generating…" : "Generate with AI"}
        </button>
        <span className="text-xs text-[#5C6370]">
          Uses your title, category, and format. You review before anything changes.
        </span>
      </div>

      {error ? (
        <p className="rounded-[10px] bg-[#FFF1D6] px-3.5 py-2.5 text-xs text-[#7F4C00]">
          {error}
        </p>
      ) : null}

      {generated ? (
        <div className="rounded-[12px] border border-[#E1E4E8] bg-[#FAFAFB] p-4">
          <p className="text-xs font-bold tracking-wider text-[#E8194F] uppercase">
            AI draft — not saved yet
          </p>
          {hasExisting ? (
            <p className="mt-1.5 text-xs font-medium text-[#7F4C00]">
              Using this draft will replace your current description.
            </p>
          ) : null}
          <p className="mt-2 text-sm whitespace-pre-wrap text-[#353B47]">
            {generated}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={useGenerated}
              className="es-btn es-btn-primary es-btn-sm"
            >
              {hasExisting ? "Replace with this draft" : "Use this description"}
            </button>
            <button
              type="button"
              onClick={generate}
              disabled={mutation.isPending}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E1E4E8] bg-white px-3 text-xs font-semibold text-[#141826] hover:bg-[#F7F8FA] disabled:opacity-50"
            >
              {mutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Regenerate
            </button>
            <button
              type="button"
              onClick={() => setGenerated(null)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[#5C6370] hover:bg-[#F1F2F4]"
            >
              <X className="h-3.5 w-3.5" />
              Discard
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
