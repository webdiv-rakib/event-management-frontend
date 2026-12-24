"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { promoService } from "@/services/promo.service";
import type { PromoUpsertInput } from "@/types/promo";

export const PROMO_QUERY_KEYS = {
  all: ["organizer-promos"] as const,
  list: (eventId?: string) =>
    [...PROMO_QUERY_KEYS.all, "list", eventId ?? "all"] as const,
};

export function useOrganizerPromos(eventId?: string) {
  return useQuery({
    queryKey: PROMO_QUERY_KEYS.list(eventId),
    queryFn: () => promoService.getPromos(eventId || undefined),
  });
}

export function useCreatePromoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PromoUpsertInput) => promoService.createPromo(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROMO_QUERY_KEYS.all });
    },
  });
}

export function useUpdatePromoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      id,
      input,
    }: {
      eventId: string;
      id: string;
      input: Partial<PromoUpsertInput>;
    }) => promoService.updatePromo(eventId, id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROMO_QUERY_KEYS.all });
    },
  });
}

export function useDeletePromoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, id }: { eventId: string; id: string }) =>
      promoService.deletePromo(eventId, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROMO_QUERY_KEYS.all });
    },
  });
}
