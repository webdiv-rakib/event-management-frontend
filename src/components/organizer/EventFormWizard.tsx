"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type SubmitHandler,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  ImageIcon,
  Info,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AiDescriptionGenerator } from "@/components/organizer/AiDescriptionGenerator";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import {
  useCreateEventMutation,
  useEventCategories,
  useUpdateEventMutation,
} from "@/hooks/useEvents";
import { cn } from "@/lib/format";
import {
  buildEventApiPayload,
  eventFormSchema,
  STEP_FIELDS,
  toLocalDateTimeInput,
  type EventFormValues,
} from "@/schemas/event.schema";
import {
  DEFAULT_EVENT_CATEGORIES,
  eventService,
} from "@/services/event.service";
import { organizerService } from "@/services/organizer.service";
import { useAuth } from "@/context/AuthContext";
import type { EventFormat, EventItem, EventVisibility } from "@/types/event";

const STEPS = [
  { id: 0, label: "Basics" },
  { id: 1, label: "Venue & schedule" },
  { id: 2, label: "Tickets" },
  { id: 3, label: "Promo codes" },
  { id: 4, label: "Review & submit" },
] as const;

const TIER_PRESETS = [
  {
    name: "Early Bird",
    description: "Limited early release access at the best price.",
    price: 500,
    totalQuantity: 100,
    minPerBooking: 1,
    maxPerBooking: 4,
    status: "ACTIVE" as const,
  },
  {
    name: "General Admission",
    description: "Standard full-event entry pass.",
    price: 1000,
    totalQuantity: 250,
    minPerBooking: 1,
    maxPerBooking: 10,
    status: "ACTIVE" as const,
  },
  {
    name: "VIP Pass",
    description: "Priority seating, lounge access, and swag kit.",
    price: 2500,
    totalQuantity: 50,
    minPerBooking: 1,
    maxPerBooking: 4,
    status: "ACTIVE" as const,
  },
  {
    name: "Student",
    description: "Discounted entry with valid student ID.",
    price: 350,
    totalQuantity: 100,
    minPerBooking: 1,
    maxPerBooking: 2,
    status: "ACTIVE" as const,
  },
];

const TIMEZONES = [
  "Asia/Dhaka",
  "UTC",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
];

function getDefaultDateRange(): { startAt: string; endAt: string } {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  start.setHours(10, 0, 0, 0);

  const end = new Date(start);
  end.setHours(18, 0, 0, 0);

  return {
    startAt: toLocalDateTimeInput(start.toISOString()),
    endAt: toLocalDateTimeInput(end.toISOString()),
  };
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

interface EventFormWizardProps {
  mode: "create" | "edit";
  initialEvent?: EventItem;
}

export function EventFormWizard({ mode, initialEvent }: EventFormWizardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { data: categoryResult } = useEventCategories();
  const categories = categoryResult?.categories ?? DEFAULT_EVENT_CATEGORIES;
  const usingFallbackCategories = categoryResult?.isFallback ?? false;

  const createEventMutation = useCreateEventMutation();
  const updateEventMutation = useUpdateEventMutation(initialEvent?.id || "");

  const [step, setStep] = useState(0);
  const [expandedTier, setExpandedTier] = useState<number>(0);
  const [pendingStatus, setPendingStatus] = useState<"DRAFT" | "PUBLISHED">(
    "PUBLISHED"
  );
  const [isSyncingExtras, setIsSyncingExtras] = useState(false);

  const defaultValues = useMemo<EventFormValues>(() => {
    const defaultDates = getDefaultDateRange();

    if (initialEvent) {
      return {
        title: initialEvent.title,
        shortDescription: initialEvent.shortDescription || "",
        description: initialEvent.description || "",
        categoryId: initialEvent.categoryId || categories[0]?.id || "",
        visibility: initialEvent.visibility || "PUBLIC",
        bannerUrl: initialEvent.bannerUrl || "",
        format: initialEvent.format || "IN_PERSON",
        venueName: initialEvent.venueName || "",
        address: initialEvent.address || "",
        city: initialEvent.city || "",
        country: initialEvent.country || "Bangladesh",
        onlineUrl: initialEvent.onlineUrl || "",
        startAt: toLocalDateTimeInput(initialEvent.startAt) || defaultDates.startAt,
        endAt: toLocalDateTimeInput(initialEvent.endAt) || defaultDates.endAt,
        timezone: initialEvent.timezone || "Asia/Dhaka",
        capacity: initialEvent.capacity ?? "",
        ticketTypes:
          initialEvent.ticketTypes && initialEvent.ticketTypes.length > 0
            ? initialEvent.ticketTypes.map((tier) => ({
                id: tier.id,
                name: tier.name,
                description: tier.description || "",
                price: Number(tier.price),
                totalQuantity: Number(tier.totalQuantity),
                minPerBooking: Number(tier.minPerBooking || 1),
                maxPerBooking: Number(tier.maxPerBooking || 10),
                saleStartsAt: toLocalDateTimeInput(tier.saleStartsAt),
                saleEndsAt: toLocalDateTimeInput(tier.saleEndsAt),
                status: tier.status || "ACTIVE",
              }))
            : [
                {
                  name: "General Admission",
                  description: "Standard full-event entry pass.",
                  price: 500,
                  totalQuantity: 100,
                  minPerBooking: 1,
                  maxPerBooking: 10,
                  saleStartsAt: "",
                  saleEndsAt: "",
                  status: "ACTIVE",
                },
              ],
        promoCodes: [],
      };
    }

    return {
      title: "",
      shortDescription: "",
      description: "",
      categoryId: DEFAULT_EVENT_CATEGORIES[0].id,
      visibility: "PUBLIC",
      bannerUrl: "",
      format: "IN_PERSON",
      venueName: "",
      address: "",
      city: "Dhaka",
      country: "Bangladesh",
      onlineUrl: "",
      startAt: defaultDates.startAt,
      endAt: defaultDates.endAt,
      timezone: "Asia/Dhaka",
      capacity: 400,
      ticketTypes: [
        {
          ...TIER_PRESETS[0],
          saleStartsAt: "",
          saleEndsAt: "",
        },
        {
          ...TIER_PRESETS[1],
          saleStartsAt: "",
          saleEndsAt: "",
        },
      ],
      promoCodes: [],
    };
  }, [categories, initialEvent]);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues,
    mode: "onTouched",
  });

  const {
    fields: tierFields,
    append: appendTier,
    remove: removeTier,
  } = useFieldArray({
    control,
    name: "ticketTypes",
  });

  const {
    fields: promoFields,
    append: appendPromo,
    remove: removePromo,
  } = useFieldArray({
    control,
    name: "promoCodes",
  });

  const watchedValues = useWatch({ control });

  // The form opens with a default category. Once the real list has loaded, move
  // to its first entry if the chosen one is not in it, or the API refuses it.
  const selectedCategoryId = watchedValues.categoryId;
  useEffect(() => {
    if (!categoryResult || categories.length === 0) return;
    if (!categories.some((category) => category.id === selectedCategoryId)) {
      setValue("categoryId", categories[0].id);
    }
  }, [categories, categoryResult, selectedCategoryId, setValue]);
  const watchedFormat = watchedValues.format || "IN_PERSON";
  const watchedVisibility = watchedValues.visibility || "PUBLIC";
  const watchedBannerUrl = watchedValues.bannerUrl || "";
  const watchedCapacity = Number(watchedValues.capacity || 0);
  const watchedTiers = useMemo(
    () => watchedValues.ticketTypes ?? [],
    [watchedValues.ticketTypes]
  );
  const watchedPromos = useMemo(
    () => watchedValues.promoCodes ?? [],
    [watchedValues.promoCodes]
  );

  // Live financial & capacity calculations
  const totalAllocatedSeats = useMemo(
    () =>
      watchedTiers.reduce(
        (sum, tier) => sum + (Number(tier?.totalQuantity) || 0),
        0
      ),
    [watchedTiers]
  );

  const potentialGross = useMemo(
    () =>
      watchedTiers.reduce(
        (sum, tier) =>
          sum +
          (Number(tier?.price) || 0) * (Number(tier?.totalQuantity) || 0),
        0
      ),
    [watchedTiers]
  );

  const averagePrice =
    totalAllocatedSeats > 0 ? potentialGross / totalAllocatedSeats : 0;

  const capacityPercent =
    watchedCapacity > 0
      ? Math.min(Math.round((totalAllocatedSeats / watchedCapacity) * 100), 100)
      : 0;
  const isOverCapacity =
    watchedCapacity > 0 && totalAllocatedSeats > watchedCapacity;
  const isNearCapacity =
    watchedCapacity > 0 && !isOverCapacity && capacityPercent >= 90;

  const goToNextStep = async () => {
    const fieldsToValidate = STEP_FIELDS[step];
    if (fieldsToValidate && fieldsToValidate.length > 0) {
      const valid = await trigger(fieldsToValidate);
      if (!valid) {
        toast.error("Please fix the highlighted fields before continuing.");
        return;
      }
    }
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const handleStepClick = async (targetStep: number) => {
    if (targetStep <= step) {
      setStep(targetStep);
      return;
    }
    const fieldsToValidate = STEP_FIELDS[step];
    if (fieldsToValidate && fieldsToValidate.length > 0) {
      const valid = await trigger(fieldsToValidate);
      if (!valid) {
        toast.error("Complete the current step before skipping ahead.");
        return;
      }
    }
    setStep(targetStep);
  };

  const onSubmitWithStatus = (targetStatus: "DRAFT" | "PUBLISHED") => {
    setPendingStatus(targetStatus);
    const submitHandler: SubmitHandler<EventFormValues> = async (values) => {
      setIsSyncingExtras(true);
      try {
        const { status, ...details } = buildEventApiPayload(values, targetStatus);
        // An event that is already published keeps its status when it is edited.
        const keepStatus = mode === "edit" && initialEvent?.status === "PUBLISHED";
        // Promo codes need an organization, so a new event joins the organizer's own.
        const organizationId =
          mode === "create" && user?.role === "ORGANIZER"
            ? await organizerService.getOwnOrganizationId()
            : null;
        const res =
          mode === "edit" && initialEvent?.id
            ? await updateEventMutation.mutateAsync(
                keepStatus ? details : { ...details, status }
              )
            : await createEventMutation.mutateAsync({
                ...details,
                status,
                ...(organizationId ? { organizationId } : {}),
              });

        const savedEvent = res.data;
        const skippedReasons: string[] = [];

        if (savedEvent?.id) {
          await eventService.syncTicketTypes(
            savedEvent.id,
            values.ticketTypes
          );

          if (values.promoCodes.length > 0) {
            const promoSync = await eventService.createPromoCodes(
              savedEvent,
              values.promoCodes
            );
            if (promoSync.skipped && promoSync.reason) {
              skippedReasons.push(promoSync.reason);
            }
          }
        }

        const outcome =
          mode === "edit"
            ? "Event updated successfully!"
            : savedEvent?.status === "PENDING_APPROVAL"
              ? "Event sent for approval. You can publish it once an admin approves it."
              : savedEvent?.status === "PUBLISHED"
                ? "Event published successfully!"
                : "Event saved as draft!";
        toast.success([outcome, ...skippedReasons].join(" "));

        router.push(ROUTES.ORGANIZER_DASHBOARD);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not save event. Please review your details."
        );
      } finally {
        setIsSyncingExtras(false);
      }
    };

    void handleSubmit(submitHandler, () => {
      toast.error("Please review invalid fields across the wizard steps.");
    })();
  };

  const isBusy =
    isSubmitting ||
    isSyncingExtras ||
    createEventMutation.isPending ||
    updateEventMutation.isPending;

  const selectedCategoryName =
    categories.find((c) => c.id === watchedValues.categoryId)?.name ||
    "Uncategorized";

  const addPresetTier = (preset: (typeof TIER_PRESETS)[number]) => {
    const existingNames = new Set(
      watchedTiers.map((t) => (t?.name || "").trim().toLowerCase())
    );
    let candidateName = preset.name;
    let suffix = 2;
    while (existingNames.has(candidateName.toLowerCase())) {
      candidateName = `${preset.name} ${suffix}`;
      suffix += 1;
    }
    const nextIndex = tierFields.length;
    appendTier({
      ...preset,
      name: candidateName,
      saleStartsAt: "",
      saleEndsAt: "",
    });
    setExpandedTier(nextIndex);
  };

  const duplicateTier = (index: number) => {
    const source = watchedTiers[index];
    if (!source) return;
    const nextIndex = tierFields.length;
    appendTier({
      name: `${source.name || "Tier"} Copy`,
      description: source.description || "",
      price: Number(source.price || 0),
      totalQuantity: Number(source.totalQuantity || 50),
      minPerBooking: Number(source.minPerBooking || 1),
      maxPerBooking: Number(source.maxPerBooking || 10),
      saleStartsAt: source.saleStartsAt || "",
      saleEndsAt: source.saleEndsAt || "",
      status: source.status || "ACTIVE",
    });
    setExpandedTier(nextIndex);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={ROUTES.ORGANIZER_DASHBOARD}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--es-muted) transition hover:text-(--es-ink)"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to organizer dashboard
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
              {mode === "edit" ? "Edit event" : "Create event"}
            </h1>
            <Badge variant={mode === "edit" ? "warning" : "info"}>
              {mode === "edit" ? "Editing" : "New draft"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-(--es-muted)">
            Complete event basics, venue details, multi-tier tickets, and promo
            codes before publishing.
          </p>
        </div>
      </div>

      {/* 5-Step Horizontal Stepper */}
      <div className="overflow-x-auto border-b border-(--es-border-header)">
        <div className="flex min-w-max items-center gap-6">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => void handleStepClick(s.id)}
                className={cn(
                  "relative flex items-center gap-2 pb-3.5 text-sm transition",
                  isActive
                    ? "font-semibold text-(--es-ink)"
                    : isCompleted
                      ? "font-medium text-(--es-secondary) hover:text-(--es-ink)"
                      : "font-medium text-(--es-subtle) hover:text-(--es-secondary)"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                    isActive
                      ? "bg-(--es-primary) text-white"
                      : isCompleted
                        ? "bg-(--es-success-bg) text-(--es-success-text)"
                        : "bg-(--es-pill-bg) text-(--es-muted)"
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : s.id + 1}
                </span>
                <span>{s.label}</span>
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-(--es-primary)" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Content Grid */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left Form Steps */}
        <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
          {/* STEP 0: BASICS */}
          {step === 0 && (
            <div className="es-card space-y-5 p-6">
              <div>
                <h2 className="text-[18px] font-bold text-(--es-ink)">
                  Event basics
                </h2>
                <p className="mt-0.5 text-xs text-(--es-muted)">
                  Give your event a clear name, category, description, and
                  banner image.
                </p>
              </div>

              {usingFallbackCategories && (
                <div className="flex items-start gap-2 rounded-[10px] border border-(--es-rose-border) bg-(--es-rose-soft)/50 px-3.5 py-2.5 text-xs text-(--es-secondary)">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--es-link)" />
                  <span>
                    Showing default EventSphere categories because{" "}
                    <code className="font-mono">GET /categories</code> is not
                    available yet.
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="event-title"
                  className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                >
                  Event title <span className="text-(--es-primary)">*</span>
                </label>
                <input
                  id="event-title"
                  type="text"
                  placeholder="e.g. Dhaka Tech Summit 2027"
                  className="es-input"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-category"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    Category <span className="text-(--es-primary)">*</span>
                  </label>
                  <select
                    id="event-category"
                    className="es-input"
                    {...register("categoryId")}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                      {errors.categoryId.message}
                    </p>
                  )}
                </div>

                <div>
                  <span className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                    Visibility
                  </span>
                  <div className="grid grid-cols-3 gap-2 rounded-[10px] bg-(--es-pill-bg) p-1">
                    {(["PUBLIC", "PRIVATE", "UNLISTED"] as EventVisibility[]).map(
                      (vis) => (
                        <button
                          key={vis}
                          type="button"
                          onClick={() =>
                            setValue("visibility", vis, {
                              shouldValidate: true,
                            })
                          }
                          className={cn(
                            "h-8 rounded-[8px] text-xs font-semibold capitalize transition",
                            watchedVisibility === vis
                              ? "bg-(--es-surface) text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                              : "text-(--es-muted) hover:text-(--es-ink)"
                          )}
                        >
                          {vis.toLowerCase()}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="event-short-desc"
                  className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                >
                  Short summary
                </label>
                <input
                  id="event-short-desc"
                  type="text"
                  placeholder="One-line hook shown on event marketplace cards"
                  className="es-input"
                  {...register("shortDescription")}
                />
                {errors.shortDescription && (
                  <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                    {errors.shortDescription.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="event-desc"
                  className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                >
                  Full description
                </label>
                <textarea
                  id="event-desc"
                  rows={5}
                  placeholder="Share agenda, speakers, perks, and attendee instructions..."
                  className="w-full rounded-[10px] border border-(--es-border-input) bg-(--es-surface) px-3.5 py-2.5 text-sm text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary) focus:shadow-[0_0_0_3px_rgba(232,25,79,0.12)]"
                  {...register("description")}
                />
                {errors.description && (
                  <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                    {errors.description.message}
                  </p>
                )}
                <div className="mt-3">
                  <AiDescriptionGenerator
                    title={watchedValues.title}
                    categoryName={
                      categories.find(
                        (cat) => cat.id === watchedValues.categoryId,
                      )?.name
                    }
                    format={watchedFormat}
                    currentDescription={watchedValues.description}
                    onUse={(description) =>
                      setValue("description", description, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="event-banner"
                  className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                >
                  Banner image URL
                </label>
                <input
                  id="event-banner"
                  type="url"
                  placeholder="https://res.cloudinary.com/.../banner.jpg"
                  className="es-input"
                  {...register("bannerUrl")}
                />
                {errors.bannerUrl && (
                  <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                    {errors.bannerUrl.message}
                  </p>
                )}

                <div
                  className="mt-3 flex h-40 items-center justify-center overflow-hidden rounded-[12px] border border-dashed border-(--es-border-input) bg-(--es-surface-subtle) bg-cover bg-center"
                  style={
                    watchedBannerUrl && watchedBannerUrl.startsWith("http")
                      ? { backgroundImage: `url("${watchedBannerUrl}")` }
                      : undefined
                  }
                >
                  {!(watchedBannerUrl && watchedBannerUrl.startsWith("http")) && (
                    <div className="flex flex-col items-center gap-1.5 text-(--es-subtle)">
                      <ImageIcon className="h-6 w-6" />
                      <span className="text-xs font-medium">
                        Banner preview (16:9 recommended)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: VENUE & SCHEDULE */}
          {step === 1 && (
            <div className="es-card space-y-5 p-6">
              <div>
                <h2 className="text-[18px] font-bold text-(--es-ink)">
                  Venue &amp; schedule
                </h2>
                <p className="mt-0.5 text-xs text-(--es-muted)">
                  Choose how attendees join and set the event date, time, and
                  capacity.
                </p>
              </div>

              <div>
                <span className="mb-2 block text-[13px] font-medium text-(--es-label)">
                  Event format <span className="text-(--es-primary)">*</span>
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        value: "IN_PERSON",
                        label: "In-person",
                        desc: "Physical venue & QR gate check-in",
                        icon: <MapPin className="h-4 w-4" />,
                      },
                      {
                        value: "ONLINE",
                        label: "Online",
                        desc: "Livestream or meeting link",
                        icon: <Globe className="h-4 w-4" />,
                      },
                      {
                        value: "HYBRID",
                        label: "Hybrid",
                        desc: "Both physical venue and online stream",
                        icon: <Calendar className="h-4 w-4" />,
                      },
                    ] as Array<{
                      value: EventFormat;
                      label: string;
                      desc: string;
                      icon: React.ReactNode;
                    }>
                  ).map((item) => {
                    const active = watchedFormat === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          setValue("format", item.value, {
                            shouldValidate: true,
                          })
                        }
                        className={cn(
                          "rounded-[12px] border p-3.5 text-left transition",
                          active
                            ? "border-(--es-primary) bg-(--es-rose-soft)/40"
                            : "border-(--es-border) bg-(--es-surface) hover:border-(--es-subtle)"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-[8px]",
                            active
                              ? "bg-(--es-primary) text-white"
                              : "bg-(--es-pill-bg) text-(--es-muted)"
                          )}
                        >
                          {item.icon}
                        </div>
                        <p className="mt-2.5 text-sm font-semibold text-(--es-ink)">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs text-(--es-muted)">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {watchedFormat !== "ONLINE" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="event-venue"
                      className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                    >
                      Venue name <span className="text-(--es-primary)">*</span>
                    </label>
                    <input
                      id="event-venue"
                      type="text"
                      placeholder="e.g. Bangabandhu International Conference Centre"
                      className="es-input"
                      {...register("venueName")}
                    />
                    {errors.venueName && (
                      <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                        {errors.venueName.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="event-address"
                      className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                    >
                      Street address
                    </label>
                    <input
                      id="event-address"
                      type="text"
                      placeholder="Agargaon, Sher-E-Bangla Nagar"
                      className="es-input"
                      {...register("address")}
                    />
                    {errors.address && (
                      <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                        {errors.address.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="event-city"
                      className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                    >
                      City
                    </label>
                    <input
                      id="event-city"
                      type="text"
                      placeholder="Dhaka"
                      className="es-input"
                      {...register("city")}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="event-country"
                      className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                    >
                      Country <span className="text-(--es-primary)">*</span>
                    </label>
                    <input
                      id="event-country"
                      type="text"
                      placeholder="Bangladesh"
                      className="es-input"
                      {...register("country")}
                    />
                    {errors.country && (
                      <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                        {errors.country.message}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {watchedFormat !== "IN_PERSON" && (
                <div>
                  <label
                    htmlFor="event-online-url"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    Online meeting / stream URL{" "}
                    {watchedFormat === "ONLINE" && (
                      <span className="text-(--es-primary)">*</span>
                    )}
                  </label>
                  <input
                    id="event-online-url"
                    type="url"
                    placeholder="https://meet.google.com/..."
                    className="es-input"
                    {...register("onlineUrl")}
                  />
                  {errors.onlineUrl && (
                    <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                      {errors.onlineUrl.message}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-4 border-t border-(--es-border-divider) pt-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-start"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    Start date &amp; time{" "}
                    <span className="text-(--es-primary)">*</span>
                  </label>
                  <input
                    id="event-start"
                    type="datetime-local"
                    className="es-input"
                    {...register("startAt")}
                  />
                  {errors.startAt && (
                    <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                      {errors.startAt.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="event-end"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    End date &amp; time{" "}
                    <span className="text-(--es-primary)">*</span>
                  </label>
                  <input
                    id="event-end"
                    type="datetime-local"
                    className="es-input"
                    {...register("endAt")}
                  />
                  {errors.endAt && (
                    <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                      {errors.endAt.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="event-timezone"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    Timezone
                  </label>
                  <select
                    id="event-timezone"
                    className="es-input"
                    {...register("timezone")}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="event-capacity"
                    className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
                  >
                    Total venue capacity
                  </label>
                  <input
                    id="event-capacity"
                    type="number"
                    min={1}
                    placeholder="e.g. 500"
                    className="es-input"
                    {...register("capacity")}
                  />
                  {errors.capacity && (
                    <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                      {errors.capacity.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TICKET TIERS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="es-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-bold text-(--es-ink)">
                      Ticket tiers
                    </h2>
                    <p className="mt-0.5 text-xs text-(--es-muted)">
                      Configure pricing, quantity caps, per-order limits, and
                      sales windows.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIndex = tierFields.length;
                      appendTier({
                        name: `Tier ${nextIndex + 1}`,
                        description: "",
                        price: 500,
                        totalQuantity: 50,
                        minPerBooking: 1,
                        maxPerBooking: 10,
                        saleStartsAt: "",
                        saleEndsAt: "",
                        status: "ACTIVE",
                      });
                      setExpandedTier(nextIndex);
                    }}
                    className="es-btn es-btn-primary es-btn-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Add custom tier
                  </button>
                </div>

                {/* Preset Chips */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-(--es-muted)">
                    Quick add:
                  </span>
                  {TIER_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => addPresetTier(preset)}
                      className="es-chip transition hover:border-(--es-primary) hover:bg-(--es-rose-soft)/50 hover:text-(--es-danger-text)"
                    >
                      <Plus className="h-3 w-3" />
                      {preset.name}
                    </button>
                  ))}
                </div>

                {errors.ticketTypes?.root?.message && (
                  <p className="mt-3 text-xs font-medium text-(--es-danger-text)">
                    {errors.ticketTypes.root.message}
                  </p>
                )}
              </div>

              {/* Collapsible Tier Cards */}
              {tierFields.map((field, index) => {
                const isExpanded = expandedTier === index;
                const tier = watchedTiers[index];
                const tierError = errors.ticketTypes?.[index];
                const tierRevenue =
                  (Number(tier?.price) || 0) *
                  (Number(tier?.totalQuantity) || 0);

                return (
                  <div
                    key={field.id}
                    className={cn(
                      "es-card overflow-hidden transition",
                      tierError && "border-(--es-primary)"
                    )}
                  >
                    {/* Accordion Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-(--es-surface-subtle) px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTier(isExpanded ? -1 : index)
                        }
                        className="flex flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-(--es-rose-soft) text-(--es-primary)">
                          <Ticket className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-(--es-ink)">
                              {tier?.name || `Tier ${index + 1}`}
                            </span>
                            <Badge
                              variant={
                                tier?.status === "INACTIVE"
                                  ? "neutral"
                                  : "success"
                              }
                            >
                              {tier?.status === "INACTIVE"
                                ? "Inactive"
                                : "Active"}
                            </Badge>
                            {tierError && (
                              <Badge variant="danger">Needs fix</Badge>
                            )}
                          </div>
                          <p className="text-xs text-(--es-muted)">
                            {Number(tier?.price || 0) === 0
                              ? "Free"
                              : formatBDT(Number(tier?.price || 0))}{" "}
                            &middot; {Number(tier?.totalQuantity || 0)} seats
                            &middot; Potential {formatBDT(tierRevenue)}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => duplicateTier(index)}
                          title="Duplicate tier"
                          className="es-icon-btn h-8 w-8"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {tierFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              removeTier(index);
                              setExpandedTier(0);
                            }}
                            title="Delete tier"
                            className="es-icon-btn h-8 w-8 hover:border-(--es-rose-border) hover:bg-(--es-danger-bg) hover:text-(--es-danger-text)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTier(isExpanded ? -1 : index)
                          }
                          aria-label={
                            isExpanded ? "Collapse tier" : "Expand tier"
                          }
                          className="es-icon-btn h-8 w-8"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Accordion Body */}
                    {isExpanded && (
                      <div className="grid gap-4 border-t border-(--es-border-divider) p-5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Tier name <span className="text-(--es-primary)">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Early Bird"
                            className="es-input"
                            {...register(`ticketTypes.${index}.name`)}
                          />
                          {tierError?.name && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.name.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Status
                          </label>
                          <select
                            className="es-input"
                            {...register(`ticketTypes.${index}.status`)}
                          >
                            <option value="ACTIVE">Active (on sale)</option>
                            <option value="INACTIVE">Inactive (hidden)</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Price (BDT ৳){" "}
                            <span className="text-(--es-primary)">*</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            className="es-input"
                            {...register(`ticketTypes.${index}.price`)}
                          />
                          {tierError?.price && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.price.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Quantity cap{" "}
                            <span className="text-(--es-primary)">*</span>
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="1"
                            className="es-input"
                            {...register(`ticketTypes.${index}.totalQuantity`)}
                          />
                          {tierError?.totalQuantity && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.totalQuantity.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Min per booking
                          </label>
                          <input
                            type="number"
                            min={1}
                            className="es-input"
                            {...register(`ticketTypes.${index}.minPerBooking`)}
                          />
                          {tierError?.minPerBooking && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.minPerBooking.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Max per booking
                          </label>
                          <input
                            type="number"
                            min={1}
                            className="es-input"
                            {...register(`ticketTypes.${index}.maxPerBooking`)}
                          />
                          {tierError?.maxPerBooking && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.maxPerBooking.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Sales start{" "}
                            <span className="text-(--es-subtle)">(optional)</span>
                          </label>
                          <input
                            type="datetime-local"
                            className="es-input"
                            {...register(`ticketTypes.${index}.saleStartsAt`)}
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Sales end{" "}
                            <span className="text-(--es-subtle)">(optional)</span>
                          </label>
                          <input
                            type="datetime-local"
                            className="es-input"
                            {...register(`ticketTypes.${index}.saleEndsAt`)}
                          />
                          {tierError?.saleEndsAt && (
                            <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                              {tierError.saleEndsAt.message}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-[13px] font-medium text-(--es-label)">
                            Tier perks / description{" "}
                            <span className="text-(--es-subtle)">(optional)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="What is included with this pass?"
                            className="es-input"
                            {...register(`ticketTypes.${index}.description`)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* STEP 3: PROMO CODES */}
          {step === 3 && (
            <div className="es-card space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-(--es-ink)">
                    Promo codes
                  </h2>
                  <p className="mt-0.5 text-xs text-(--es-muted)">
                    Optional discount codes attendees can apply during checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    appendPromo({
                      code: promoFields.length === 0 ? "HEXA10" : "",
                      discountType: "PERCENTAGE",
                      discountValue: 10,
                      maxUses: 50,
                      expiresAt: "",
                    })
                  }
                  className="es-btn es-btn-sm"
                >
                  <Plus className="h-4 w-4" />
                  Add promo code
                </button>
              </div>

              {promoFields.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-(--es-border-input) bg-(--es-surface-subtle) px-6 py-10 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-(--es-pill-bg) text-(--es-muted)">
                    <Tag className="h-4 w-4" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-(--es-ink)">
                    No promo codes added yet
                  </p>
                  <p className="mt-1 text-xs text-(--es-muted)">
                    You can skip this step or add discount codes now.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {promoFields.map((field, index) => {
                    const promoError = errors.promoCodes?.[index];
                    return (
                      <div
                        key={field.id}
                        className="rounded-[12px] border border-(--es-border) bg-(--es-surface-subtle) p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-semibold text-(--es-ink)">
                            Promo #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removePromo(index)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-(--es-danger-text) hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-(--es-label)">
                              Code
                            </label>
                            <input
                              type="text"
                              placeholder="HEXA10"
                              className="es-input h-10 uppercase"
                              {...register(`promoCodes.${index}.code`)}
                            />
                            {promoError?.code && (
                              <p className="mt-1 text-xs text-(--es-danger-text)">
                                {promoError.code.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-(--es-label)">
                              Type
                            </label>
                            <select
                              className="es-input h-10"
                              {...register(`promoCodes.${index}.discountType`)}
                            >
                              <option value="PERCENTAGE">Percentage (%)</option>
                              <option value="FIXED">Fixed (৳)</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-(--es-label)">
                              Value
                            </label>
                            <input
                              type="number"
                              min={1}
                              className="es-input h-10"
                              {...register(`promoCodes.${index}.discountValue`)}
                            />
                            {promoError?.discountValue && (
                              <p className="mt-1 text-xs text-(--es-danger-text)">
                                {promoError.discountValue.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-(--es-label)">
                              Max uses
                            </label>
                            <input
                              type="number"
                              min={1}
                              className="es-input h-10"
                              {...register(`promoCodes.${index}.maxUses`)}
                            />
                            {promoError?.maxUses && (
                              <p className="mt-1 text-xs text-(--es-danger-text)">
                                {promoError.maxUses.message}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-2 lg:col-span-4">
                            <label className="mb-1 block text-xs font-medium text-(--es-label)">
                              Expires at{" "}
                              <span className="text-(--es-subtle)">(optional)</span>
                            </label>
                            <input
                              type="datetime-local"
                              className="es-input h-10"
                              {...register(`promoCodes.${index}.expiresAt`)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: REVIEW & SUBMIT */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="es-card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[18px] font-bold text-(--es-ink)">
                    Review &amp; publish
                  </h2>
                  <Badge variant="info">{selectedCategoryName}</Badge>
                </div>

                <div className="grid gap-4 border-t border-(--es-border-divider) pt-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-(--es-muted)">Title</p>
                    <p className="mt-0.5 font-semibold text-(--es-ink)">
                      {watchedValues.title || "Untitled event"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-(--es-muted)">
                      Format &amp; Visibility
                    </p>
                    <p className="mt-0.5 font-semibold text-(--es-ink)">
                      {watchedFormat.replace("_", " ")} &middot;{" "}
                      {watchedVisibility}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-(--es-muted)">
                      Schedule
                    </p>
                    <p className="mt-0.5 font-medium text-(--es-ink)">
                      {watchedValues.startAt
                        ? new Date(watchedValues.startAt).toLocaleString()
                        : "—"}{" "}
                      ({watchedValues.timezone})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-(--es-muted)">
                      Location
                    </p>
                    <p className="mt-0.5 font-medium text-(--es-ink)">
                      {watchedFormat === "ONLINE"
                        ? watchedValues.onlineUrl || "—"
                        : [watchedValues.venueName, watchedValues.city]
                            .filter(Boolean)
                            .join(", ") || "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="es-card overflow-hidden">
                <div className="border-b border-(--es-border-divider) px-6 py-4">
                  <h3 className="text-sm font-bold text-(--es-ink)">
                    Ticket tiers ({watchedTiers.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-(--es-border-table) bg-(--es-surface-subtle) text-xs font-semibold text-(--es-muted)">
                      <tr>
                        <th className="px-6 py-3">Tier</th>
                        <th className="px-6 py-3">Price</th>
                        <th className="px-6 py-3">Seats</th>
                        <th className="px-6 py-3">Potential</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-(--es-border-divider)">
                      {watchedTiers.map((tier, idx) => (
                        <tr key={`${tier?.name}-${idx}`}>
                          <td className="px-6 py-3 font-medium text-(--es-ink)">
                            {tier?.name || `Tier ${idx + 1}`}
                          </td>
                          <td className="px-6 py-3 text-(--es-secondary)">
                            {Number(tier?.price || 0) === 0
                              ? "Free"
                              : formatBDT(Number(tier?.price || 0))}
                          </td>
                          <td className="px-6 py-3 text-(--es-secondary)">
                            {Number(tier?.totalQuantity || 0)}
                          </td>
                          <td className="px-6 py-3 font-semibold text-(--es-ink)">
                            {formatBDT(
                              (Number(tier?.price) || 0) *
                                (Number(tier?.totalQuantity) || 0)
                            )}
                          </td>
                          <td className="px-6 py-3">
                            <Badge
                              variant={
                                tier?.status === "INACTIVE"
                                  ? "neutral"
                                  : "success"
                              }
                            >
                              {tier?.status || "ACTIVE"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {watchedPromos.length > 0 && (
                <div className="es-card p-5">
                  <h3 className="text-sm font-bold text-(--es-ink)">
                    Promo codes ({watchedPromos.length})
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {watchedPromos.map((promo, i) => (
                      <span key={`${promo?.code}-${i}`} className="es-chip">
                        {promo?.code || "PROMO"} &middot;{" "}
                        {promo?.discountType === "FIXED"
                          ? `৳${promo?.discountValue}`
                          : `${promo?.discountValue}%`}{" "}
                        off ({promo?.maxUses} uses)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Right Sticky Insights Rail (EventSphere CreateEvent design) */}
        <aside className="space-y-4 xl:sticky xl:top-6">
          {/* AI Pricing Suggestion Card */}
          <div className="es-card p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-(--es-ink)">
              <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-(--es-rose-soft) text-(--es-primary)">
                <Sparkles className="h-4 w-4" />
              </span>
              AI pricing suggestion
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-(--es-muted)">
              {watchedTiers.length < 2
                ? "Adding an Early Bird and VIP tier typically boosts early conversion by 25–35%."
                : `Your average ticket price is ${formatBDT(averagePrice)} across ${watchedTiers.length} tiers. Consider a 10% promo code to accelerate week-one sales.`}
            </p>
            <div className="mt-3 rounded-[10px] bg-(--es-surface-subtle) px-3 py-2 text-xs text-(--es-secondary)">
              Projected gross revenue:{" "}
              <span className="font-bold text-(--es-ink)">
                {formatBDT(potentialGross)}
              </span>
            </div>
          </div>

          {/* Capacity Check Card */}
          <div className="es-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-(--es-ink)">
                Capacity check
              </h3>
              <Badge
                variant={
                  isOverCapacity
                    ? "danger"
                    : isNearCapacity
                      ? "warning"
                      : "success"
                }
              >
                {watchedCapacity > 0
                  ? isOverCapacity
                    ? "Over limit"
                    : `${capacityPercent}% allocated`
                  : "Flexible"}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-(--es-muted)">
              <span className="font-semibold text-(--es-ink)">
                {totalAllocatedSeats.toLocaleString("en-US")}
              </span>{" "}
              ticket seats allocated
              {watchedCapacity > 0
                ? ` of ${watchedCapacity.toLocaleString("en-US")} venue capacity.`
                : ". Set a venue capacity in step 2 to track limits."}
            </p>
            {watchedCapacity > 0 && (
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-(--es-track)">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    isOverCapacity
                      ? "bg-(--es-primary)"
                      : isNearCapacity
                        ? "bg-[#E8A400]"
                        : "bg-[#12A150]"
                  )}
                  style={{ width: `${capacityPercent}%` }}
                />
              </div>
            )}
            {isOverCapacity && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-(--es-danger-text)">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Allocated tickets exceed venue capacity.
              </p>
            )}
          </div>

          {/* Approval Info Card */}
          <div className="es-card-subtle p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-(--es-ink)">
              <ShieldCheck className="h-4 w-4 text-(--es-success-text)" />
              Approval &amp; publishing
            </div>
            <p className="mt-2 text-xs leading-relaxed text-(--es-muted)">
              Drafts remain private to your organizer dashboard. Published
              events go live on the marketplace immediately after passing basic
              validation.
            </p>
          </div>
        </aside>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky right-0 bottom-3 left-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-(--es-border) bg-(--es-surface)/95 px-5 py-3.5 shadow-[0_8px_24px_rgba(16,24,40,0.08)] backdrop-blur">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="font-semibold text-(--es-ink)">
            Step {step + 1} of {STEPS.length}
          </span>
          <span className="hidden h-4 w-px bg-(--es-border) sm:inline-block" />
          <span className="text-xs text-(--es-muted)">
            Potential gross:{" "}
            <strong className="text-sm font-bold text-(--es-ink)">
              {formatBDT(potentialGross)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
              className="es-btn es-btn-sm"
            >
              Back
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onSubmitWithStatus("DRAFT")}
            className="es-btn es-btn-sm"
          >
            {isBusy && pendingStatus === "DRAFT" && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}
            Save draft
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void goToNextStep()}
              className="es-btn es-btn-primary es-btn-sm"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onSubmitWithStatus("PUBLISHED")}
              className="es-btn es-btn-primary es-btn-sm"
            >
              {isBusy && pendingStatus === "PUBLISHED" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              {mode === "edit" ? "Save & publish" : "Publish event"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
