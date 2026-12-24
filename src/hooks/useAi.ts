"use client";

import { useMutation } from "@tanstack/react-query";
import { aiService } from "@/services/ai.service";
import type { GenerateDescriptionInput } from "@/types/ai";

/** One-shot AI actions (POST) — results live in component state, not cache. */
export function useGenerateDescriptionMutation() {
  return useMutation({
    mutationFn: (input: GenerateDescriptionInput) =>
      aiService.generateDescription(input),
  });
}

export function useSummarizeFeedbackMutation() {
  return useMutation({
    mutationFn: (eventId: string) => aiService.summarizeFeedback(eventId),
  });
}
