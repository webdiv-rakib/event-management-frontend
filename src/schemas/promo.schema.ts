import { z } from "zod";

/**
 * Promo create/edit form. Mirrors the wizard's promoCodeDraftSchema
 * (src/schemas/event.schema.ts) plus the required event scope.
 */
export const promoFormSchema = z
  .object({
    eventId: z.string().min(1, "Select an event"),
    code: z
      .string()
      .trim()
      .min(3, "Code must be at least 3 characters")
      .max(32, "Code cannot exceed 32 characters")
      .transform((val) => val.toUpperCase()),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.coerce
      .number({ invalid_type_error: "Enter a valid discount" })
      .positive("Discount must be greater than 0"),
    maxUses: z.coerce
      .number({ invalid_type_error: "Enter a valid limit" })
      .int("Must be a whole number")
      .min(1, "At least 1 use required"),
    expiresAt: z.string().optional().or(z.literal("")),
  })
  .superRefine((promo, ctx) => {
    if (promo.discountType === "PERCENTAGE" && promo.discountValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 100%",
      });
    }
  });

export type PromoFormValues = z.infer<typeof promoFormSchema>;
