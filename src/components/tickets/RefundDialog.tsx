"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useRequestRefund } from "@/hooks/useTickets";
import { ApiError } from "@/lib/axios";
import { formatTaka } from "@/lib/checkout";
import { getEventZone } from "@/lib/event-detail-format";
import { describePolicy, REFUND_REASON_MAX, refundSchema, type RefundFormValues } from "@/lib/refund";
import { REFUND_STATUS_META } from "@/lib/tickets";
import type { Order, RefundStatus, Ticket } from "@/types/ticket";

interface RefundDialogProps {
  order: Order;
  /** Every ticket in the booking: a refund always covers all of them. */
  tickets: Ticket[];
  onClose: () => void;
}

export function RefundDialog({ order, tickets, onClose }: RefundDialogProps) {
  const request = useRequestRefund();
  const lock = useRef(false);
  // Own flag: reliable with the React Compiler, which can miss RHF's formState proxy updates.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState<RefundStatus | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RefundFormValues>({
    resolver: zodResolver(refundSchema),
    defaultValues: { reason: "", confirm: false },
  });

  const zone = getEventZone({ timezone: tickets[0]?.event.timezone ?? "" });
  const amount = order.refundAmount ?? order.totalAmount;
  const eventTitle = tickets[0]?.event.title ?? order.eventTitle;

  const onSubmit = async (values: RefundFormValues) => {
    if (lock.current) return; // guards a double click or double Enter
    lock.current = true;
    setIsSubmitting(true);
    setServerError(null);
    try {
      setSent(await request.mutateAsync({ bookingId: order.id, reason: values.reason }));
    } catch (error) {
      setServerError(
        error instanceof ApiError && error.message
          ? error.message
          : "We could not send your request. Please try again."
      );
    } finally {
      lock.current = false;
      setIsSubmitting(false);
    }
  };

  if (sent) {
    const meta = REFUND_STATUS_META[sent];
    return (
      <Modal title="Refund request sent" onClose={onClose}>
        <div role="status" className="flex flex-col gap-3">
          <p className="flex items-center gap-2 font-semibold text-(--es-success-text)">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            {meta.label}
          </p>
          <p className="text-sm text-(--es-muted)">{meta.explanation}</p>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="button" className="es-btn es-btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Cancel booking and request a refund" onClose={onClose} busy={isSubmitting}>
      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="flex flex-col gap-5">
        <div
          className="flex gap-3 rounded-[12px] bg-(--es-warning-bg) p-3.5 text-sm text-(--es-warning-text)"
          role="note"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            A refund applies to the <b>whole booking</b>. All {tickets.length}{" "}
            {tickets.length === 1 ? "ticket" : "tickets"} below will be cancelled and their QR codes will stop working.
          </p>
        </div>

        <section aria-labelledby="refund-tickets">
          <h3 id="refund-tickets" className="mb-2 text-sm font-semibold">
            Tickets affected · #{order.orderNumber}
          </h3>
          <ul className="flex flex-col divide-y divide-(--es-border-divider) rounded-[12px] border border-(--es-border)">
            {tickets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-3 px-3.5 py-2.5 text-sm">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <b>{t.event.title}</b> · {t.tierName}
                </span>
                <span className="text-(--es-muted)">{t.ticketNumber}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between text-sm">
            <span className="text-(--es-muted)">{order.refundAmount !== null ? "Refund amount" : "Amount paid"}</span>
            <b>{formatTaka(amount)}</b>
          </p>
          {order.refundAmount === null && (
            <p className="mt-1 text-xs text-(--es-muted)">
              The refunded amount is confirmed by the organizer for {eventTitle}.
            </p>
          )}
        </section>

        <section aria-labelledby="refund-policy">
          <h3 id="refund-policy" className="mb-1.5 text-sm font-semibold">
            Refund policy
          </h3>
          {describePolicy(order, zone).map((line) => (
            <p key={line} className="text-sm text-(--es-muted) [overflow-wrap:anywhere]">
              {line}
            </p>
          ))}
        </section>

        <div>
          <label htmlFor="refund-reason" className="mb-1.5 block text-sm font-semibold">
            Why are you cancelling?
          </label>
          <textarea
            id="refund-reason"
            rows={3}
            maxLength={REFUND_REASON_MAX + 200}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? "refund-reason-error" : undefined}
            className="es-input h-auto min-h-24 py-3"
            {...register("reason")}
          />
          {errors.reason && (
            <p id="refund-reason-error" role="alert" className="mt-1.5 text-[13px] text-(--es-danger-text)">
              {errors.reason.message}
            </p>
          )}
        </div>

        <div>
          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.confirm)}
              aria-describedby={errors.confirm ? "refund-confirm-error" : undefined}
              className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-(--es-primary)"
              {...register("confirm")}
            />
            <span>I understand this cancels the whole booking and all of its tickets.</span>
          </label>
          {errors.confirm && (
            <p id="refund-confirm-error" role="alert" className="mt-1.5 text-[13px] text-(--es-danger-text)">
              {errors.confirm.message}
            </p>
          )}
        </div>

        {serverError && (
          <p role="alert" className="rounded-[10px] bg-(--es-danger-bg) px-3 py-2 text-sm text-(--es-danger-text)">
            {serverError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="es-btn" onClick={onClose} disabled={isSubmitting}>
            Keep my tickets
          </button>
          <button type="submit" className="es-btn es-btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isSubmitting ? "Sending…" : "Cancel booking and request refund"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
