import { z } from "zod";
import type { CreateEventPayload } from "@/types/event";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toIsoUtc(localDateTime?: string | null): string | undefined {
  if (!localDateTime || !localDateTime.trim()) return undefined;
  const parsed = new Date(localDateTime);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export function toLocalDateTimeInput(isoDate?: string | null): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  const offsetMs = parsed.getTimezoneOffset() * 60 * 1000;
  return new Date(parsed.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const ticketTierSchema = z
  .object({
    id: z.string().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Tier name must be at least 2 characters")
      .max(120, "Tier name cannot exceed 120 characters"),
    description: z.string().trim().max(500).optional().or(z.literal("")),
    price: z.coerce
      .number({ invalid_type_error: "Enter a valid price" })
      .min(0, "Price cannot be negative")
      .max(10000000, "Price is too high"),
    totalQuantity: z.coerce
      .number({ invalid_type_error: "Enter a valid quantity" })
      .int("Quantity must be a whole number")
      .min(1, "At least 1 ticket is required")
      .max(1000000, "Quantity is too high"),
    minPerBooking: z.coerce
      .number({ invalid_type_error: "Enter a valid minimum" })
      .int("Must be a whole number")
      .min(1, "Minimum must be at least 1"),
    maxPerBooking: z.coerce
      .number({ invalid_type_error: "Enter a valid maximum" })
      .int("Must be a whole number")
      .min(1, "Maximum must be at least 1"),
    saleStartsAt: z.string().optional().or(z.literal("")),
    saleEndsAt: z.string().optional().or(z.literal("")),
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .superRefine((tier, ctx) => {
    if (tier.maxPerBooking < tier.minPerBooking) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxPerBooking"],
        message: "Max per booking must be >= min per booking",
      });
    }
    if (tier.saleStartsAt && tier.saleEndsAt) {
      const start = new Date(tier.saleStartsAt).getTime();
      const end = new Date(tier.saleEndsAt).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["saleEndsAt"],
          message: "Sale end must be later than sale start",
        });
      }
    }
  });

export const promoCodeDraftSchema = z
  .object({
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

export const eventFormSchema = z
  .object({
    // Step 1: Basics
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title cannot exceed 200 characters"),
    shortDescription: z
      .string()
      .trim()
      .max(500, "Max 500 characters")
      .optional()
      .or(z.literal("")),
    description: z
      .string()
      .trim()
      .max(10000, "Max 10,000 characters")
      .optional()
      .or(z.literal("")),
    categoryId: z
      .string()
      .trim()
      .refine((val) => UUID_REGEX.test(val), "Please select a valid category"),
    visibility: z.enum(["PUBLIC", "PRIVATE", "UNLISTED"]),
    bannerUrl: z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => !val || isValidHttpUrl(val),
        "Enter a valid http:// or https:// image URL"
      ),

    // Step 2: Venue & Schedule
    format: z.enum(["IN_PERSON", "ONLINE", "HYBRID"]),
    venueName: z.string().trim().max(180).optional().or(z.literal("")),
    address: z.string().trim().max(5000).optional().or(z.literal("")),
    city: z.string().trim().max(120).optional().or(z.literal("")),
    country: z.string().trim().min(2, "Country is required").max(120),
    onlineUrl: z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => !val || isValidHttpUrl(val),
        "Enter a valid http:// or https:// URL"
      ),
    startAt: z.string().min(1, "Start date & time is required"),
    endAt: z.string().min(1, "End date & time is required"),
    timezone: z.string().trim().min(2, "Timezone is required").max(80),
    capacity: z
      .union([z.coerce.number().int().positive().max(1000000), z.literal("")])
      .optional(),

    // Step 3: Tickets
    ticketTypes: z
      .array(ticketTierSchema)
      .min(1, "Add at least one ticket tier"),

    // Step 4: Promo codes (optional)
    promoCodes: z.array(promoCodeDraftSchema),
  })
  .superRefine((values, ctx) => {
    if (values.shortDescription && values.shortDescription.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["shortDescription"],
        message: "Short description must be at least 3 characters",
      });
    }

    if (values.description && values.description.length < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["description"],
        message: "Full description must be at least 10 characters",
      });
    }

    if (values.startAt && values.endAt) {
      const start = new Date(values.startAt).getTime();
      const end = new Date(values.endAt).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endAt"],
          message: "End time must be later than start time",
        });
      }
    }

    if (values.format === "ONLINE") {
      if (!values.onlineUrl || !isValidHttpUrl(values.onlineUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["onlineUrl"],
          message: "Online events require a valid streaming/meeting URL",
        });
      }
    } else {
      if (!values.venueName || values.venueName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["venueName"],
          message: "Physical and hybrid events require a venue name",
        });
      }
    }

    // Unique tier names (case-insensitive)
    const seenNames = new Set<string>();
    values.ticketTypes.forEach((tier, index) => {
      const key = tier.name.trim().toLowerCase();
      if (key && seenNames.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ticketTypes", index, "name"],
          message: "Each ticket tier must have a unique name",
        });
      }
      if (key) seenNames.add(key);
    });
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export const STEP_FIELDS: Record<number, Array<keyof EventFormValues>> = {
  0: [
    "title",
    "shortDescription",
    "description",
    "categoryId",
    "visibility",
    "bannerUrl",
  ],
  1: [
    "format",
    "venueName",
    "address",
    "city",
    "country",
    "onlineUrl",
    "startAt",
    "endAt",
    "timezone",
    "capacity",
  ],
  2: ["ticketTypes"],
  3: ["promoCodes"],
  4: [],
};

/**
 * Builds a strict backend payload for POST /events or PATCH /events/:id.
 * Omits empty optional strings and never includes nested ticketTypes/promoCodes.
 */
export function buildEventApiPayload(
  values: EventFormValues,
  targetStatus: "DRAFT" | "PUBLISHED"
): CreateEventPayload {
  const startIso = toIsoUtc(values.startAt) || new Date().toISOString();
  const endIso =
    toIsoUtc(values.endAt) ||
    new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

  const payload: CreateEventPayload = {
    title: values.title.trim(),
    categoryId: values.categoryId.trim(),
    format: values.format,
    visibility: values.visibility,
    country: values.country.trim() || "Bangladesh",
    startAt: startIso,
    endAt: endIso,
    timezone: values.timezone.trim() || "Asia/Dhaka",
    status: targetStatus,
  };

  if (values.shortDescription?.trim()) {
    payload.shortDescription = values.shortDescription.trim();
  }
  if (values.description?.trim()) {
    payload.description = values.description.trim();
  }
  if (values.venueName?.trim()) {
    payload.venueName = values.venueName.trim();
  }
  if (values.address?.trim() && values.address.trim().length >= 5) {
    payload.address = values.address.trim();
  }
  if (values.city?.trim() && values.city.trim().length >= 2) {
    payload.city = values.city.trim();
  }
  if (values.onlineUrl?.trim()) {
    payload.onlineUrl = values.onlineUrl.trim();
  }
  if (values.bannerUrl?.trim()) {
    payload.bannerUrl = values.bannerUrl.trim();
  }
  if (typeof values.capacity === "number" && values.capacity > 0) {
    payload.capacity = values.capacity;
  }

  return payload;
}
