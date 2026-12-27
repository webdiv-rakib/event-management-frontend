"use client";

import { useMemo, useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Loader2, Pencil, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import {
  useCreatePromoMutation,
  useOrganizerPromos,
  useUpdatePromoMutation,
} from "@/hooks/useOrganizerPromos";
import { useMyEvents } from "@/hooks/useOrganizer";
import { ApiError } from "@/lib/axios";
import { cn, formatDate } from "@/lib/format";
import { promoFormSchema, type PromoFormValues } from "@/schemas/promo.schema";
import type { OrganizerPromo } from "@/types/promo";

const INPUT_CLASS =
  "h-10 w-full rounded-[10px] border border-(--es-border-control) bg-(--es-surface) px-3 text-sm text-(--es-ink) outline-none focus:border-(--es-primary)";

function promoEventId(promo: OrganizerPromo): string {
  return promo.eventId ?? promo.event?.id ?? "";
}

function isExpired(promo: OrganizerPromo): boolean {
  if (!promo.expiresAt) return false;
  const date = new Date(promo.expiresAt);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

function statusBadge(promo: OrganizerPromo) {
  if (isExpired(promo)) return <Badge variant="danger">EXPIRED</Badge>;
  if (promo.isActive === false) return <Badge variant="neutral">INACTIVE</Badge>;
  return <Badge variant="success">ACTIVE</Badge>;
}

function discountLabel(promo: OrganizerPromo): string {
  const value = Number(promo.discountValue).toLocaleString("en-US");
  return promo.discountType === "PERCENTAGE" ? `${value}% off` : `৳${value} off`;
}

/** ISO instant → `datetime-local` input value in local time. */
function toLocalInputValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function mutationErrorToast(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.statusCode === 404) {
    toast.error("Promo code API (BE-11) is not deployed yet.");
    return;
  }
  toast.error(error instanceof Error ? error.message : fallback);
}

interface PromoFormModalProps {
  editing: OrganizerPromo | null;
  events: Array<{ id: string; title: string }>;
  defaultEventId: string;
  onClose: () => void;
}

function PromoFormModal({
  editing,
  events,
  defaultEventId,
  onClose,
}: PromoFormModalProps) {
  const createMutation = useCreatePromoMutation();
  const updateMutation = useUpdatePromoMutation();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PromoFormValues>({
    resolver: zodResolver(promoFormSchema),
    mode: "onTouched",
    defaultValues: editing
      ? {
          eventId: promoEventId(editing),
          code: editing.code,
          discountType: editing.discountType,
          discountValue: editing.discountValue,
          maxUses: editing.maxUses,
          expiresAt: toLocalInputValue(editing.expiresAt) || "",
        }
      : {
          eventId: defaultEventId,
          code: "",
          discountType: "PERCENTAGE",
          discountValue: 10,
          maxUses: 100,
          expiresAt: "",
        },
  });

  const onSubmit: SubmitHandler<PromoFormValues> = (values) => {
    const input = {
      eventId: values.eventId,
      code: values.code,
      discountType: values.discountType,
      discountValue: values.discountValue,
      maxUses: values.maxUses,
      expiresAt: values.expiresAt || null,
    };
    if (editing) {
      updateMutation.mutate(
        { id: editing.id, input },
        {
          onSuccess: () => {
            toast.success(`Promo code ${values.code} updated`);
            onClose();
          },
          onError: (error) => mutationErrorToast(error, "Failed to update promo code"),
        },
      );
    } else {
      createMutation.mutate(input, {
        onSuccess: () => {
          toast.success(`Promo code ${values.code} created`);
          onClose();
        },
        onError: (error) => mutationErrorToast(error, "Failed to create promo code"),
      });
    }
  };

  return (
    <Modal
      title={editing ? `Edit promo code ${editing.code}` : "Create promo code"}
      onClose={onClose}
      busy={isSaving}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {editing ? (
          <p className="text-xs text-(--es-muted)">
            The event, code and discount type cannot be changed after a promo code is
            created. Turn this code off and create a new one instead.
          </p>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">Event</span>
          <select
              {...register("eventId")}
              className={cn(INPUT_CLASS, editing && "pointer-events-none opacity-60")}
              aria-disabled={Boolean(editing)}
              tabIndex={editing ? -1 : undefined}
              defaultValue={undefined}
            >
            <option value="" disabled>
              Select an event
            </option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
          {errors.eventId ? (
            <span className="mt-1 block text-xs text-(--es-danger-text)">{errors.eventId.message}</span>
          ) : null}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">Code</span>
          <input
            {...register("code")}
            placeholder="EID10"
            readOnly={Boolean(editing)}
            className={cn(INPUT_CLASS, "uppercase", editing && "opacity-60")}
          />
          {errors.code ? (
            <span className="mt-1 block text-xs text-(--es-danger-text)">{errors.code.message}</span>
          ) : null}
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
              Discount type
            </span>
            <select
              {...register("discountType")}
              className={cn(INPUT_CLASS, editing && "pointer-events-none opacity-60")}
              aria-disabled={Boolean(editing)}
              tabIndex={editing ? -1 : undefined}
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed amount (৳)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
              Discount value
            </span>
            <input
              {...register("discountValue")}
              type="number"
              min={0}
              step="any"
              className={INPUT_CLASS}
            />
            {errors.discountValue ? (
              <span className="mt-1 block text-xs text-(--es-danger-text)">
                {errors.discountValue.message}
              </span>
            ) : null}
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">Max uses</span>
            <input
              {...register("maxUses")}
              type="number"
              min={1}
              step={1}
              className={INPUT_CLASS}
            />
            {errors.maxUses ? (
              <span className="mt-1 block text-xs text-(--es-danger-text)">{errors.maxUses.message}</span>
            ) : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
              Expires at <span className="text-(--es-muted)">(optional)</span>
            </span>
            <input {...register("expiresAt")} type="datetime-local" className={INPUT_CLASS} />
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg border border-(--es-border-control) px-4 text-sm font-semibold text-(--es-ink) hover:bg-(--es-surface-subtle) disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="es-btn es-btn-primary h-9 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {editing ? "Save changes" : "Create promo code"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function OrganizerPromosClient() {
  const [eventFilter, setEventFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OrganizerPromo | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: eventsRes, isLoading: eventsLoading } = useMyEvents({
    page: 1,
    limit: 50,
  });
  const events = useMemo(() => eventsRes?.data ?? [], [eventsRes?.data]);
  const eventTitleById = useMemo(
    () => new Map(events.map((event) => [event.id, event.title])),
    [events],
  );

  const promosQuery = useOrganizerPromos(eventFilter || undefined);
  const updateMutation = useUpdatePromoMutation();

  const promos = promosQuery.data?.items ?? [];

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied ${code}`);
      window.setTimeout(() => setCopiedCode(null), 1500);
    } catch {
      toast.error("Could not copy — copy it manually.");
    }
  };

  const togglePromo = (promo: OrganizerPromo) => {
    const nextActive = promo.isActive === false;
    updateMutation.mutate(
      { id: promo.id, input: { isActive: nextActive } },
      {
        onSuccess: () =>
          toast.success(`${promo.code} ${nextActive ? "activated" : "deactivated"}`),
        onError: (error) => mutationErrorToast(error, "Failed to update promo code"),
      },
    );
  };

  if (eventsLoading) return <PageLoader label="Loading your events…" />;

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="Create an event first — promo codes are scoped to an event."
        actionLabel="Create event"
        actionHref="/organizer/events/new"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
            <Tag className="h-6 w-6 text-(--es-primary)" />
            Promo codes
          </h1>
          <p className="mt-1 text-sm text-(--es-muted)">
            Create, copy, and manage discount codes for your events.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter promos by event"
            className="h-9 rounded-[10px] border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-medium text-(--es-ink) outline-none focus:border-(--es-primary)"
          >
            <option value="">All events</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="es-btn es-btn-primary es-btn-sm h-9"
          >
            <Plus className="h-4 w-4" />
            New promo code
          </button>
        </div>
      </div>

      {promosQuery.isLoading ? (
        <PageLoader label="Loading promo codes…" />
      ) : promosQuery.isError ? (
        <ErrorState
          title="Could not load promo codes"
          message={
            promosQuery.error instanceof Error
              ? promosQuery.error.message
              : "Please try again."
          }
          onRetry={() => void promosQuery.refetch()}
        />
      ) : promosQuery.data?.endpointPending ? (
        <EmptyState
          title="Promo codes aren't available yet"
          description="The promo backend (BE-11) hasn't landed for dashboard management yet. Codes created from the event wizard sync automatically once it ships."
        />
      ) : promos.length === 0 ? (
        <EmptyState
          title="No promo codes yet"
          description="Create your first discount code to start promoting an event."
          actionLabel="Create promo code"
          onAction={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="es-card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-(--es-border-header) text-xs tracking-wide text-(--es-muted) uppercase">
                <th className="px-5 py-3 font-semibold">Code</th>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">Discount</th>
                <th className="px-5 py-3 font-semibold">Usage</th>
                <th className="px-5 py-3 font-semibold">Expires</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--es-border-header)">
              {promos.map((promo) => {
                const used = promo.usedCount ?? 0;
                const max = promo.maxUses;
                const pct =
                  max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
                const isActive = promo.isActive !== false;
                const isToggling =
                  updateMutation.isPending &&
                  updateMutation.variables?.id === promo.id;
                return (
                  <tr key={promo.id}>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5">
                        <code className="rounded-md bg-(--es-pill-bg) px-2 py-0.5 font-mono text-xs font-bold text-(--es-ink)">
                          {promo.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => void copyCode(promo.code)}
                          aria-label={`Copy promo code ${promo.code}`}
                          title="Copy code"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-(--es-muted) hover:bg-(--es-surface-subtle) hover:text-(--es-ink)"
                        >
                          {copiedCode === promo.code ? (
                            <Check className="h-4 w-4 text-(--es-success-text)" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-(--es-ink)">
                      {promo.event?.title ??
                        (promoEventId(promo)
                          ? eventTitleById.get(promoEventId(promo)) ?? "—"
                          : "—")}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-(--es-ink)">
                      {discountLabel(promo)}
                    </td>
                    <td className="px-5 py-3.5">
                      {max > 0 ? (
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-24 overflow-hidden rounded-full bg-(--es-border)">
                            <span
                              className="block h-full rounded-full bg-(--es-primary)"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                          <span className="text-xs whitespace-nowrap text-(--es-muted)">
                            {used} / {max}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-(--es-muted)">{used} used · unlimited</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-(--es-muted)">
                      {promo.expiresAt ? formatDate(promo.expiresAt) : "Never"}
                    </td>
                    <td className="px-5 py-3.5">{statusBadge(promo)}</td>
                    <td className="px-5 py-3.5">
                      <span className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          aria-label={`${isActive ? "Deactivate" : "Activate"} promo code ${promo.code}`}
                          disabled={isToggling}
                          onClick={() => togglePromo(promo)}
                          className={cn(
                            "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50",
                            isActive ? "bg-[#0B6635]" : "bg-(--es-subtle)",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute top-0.5 h-5 w-5 rounded-full bg-(--es-surface) shadow transition-all",
                              isActive ? "left-[22px]" : "left-0.5",
                            )}
                          />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit promo code ${promo.code}`}
                          title="Edit"
                          onClick={() => {
                            setEditing(promo);
                            setFormOpen(true);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-(--es-muted) hover:bg-(--es-surface-subtle) hover:text-(--es-ink)"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {formOpen ? (
        <PromoFormModal
          editing={editing}
          events={events}
          defaultEventId={eventFilter || events[0]?.id || ""}
          onClose={() => setFormOpen(false)}
        />
      ) : null}

    </div>
  );
}
