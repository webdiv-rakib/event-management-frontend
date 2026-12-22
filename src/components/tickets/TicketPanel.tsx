"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Download, Loader2, QrCode as QrIcon, TicketX } from "lucide-react";
import { toast } from "sonner";
import { QrCode } from "@/components/tickets/QrCode";
import { RefundDialog } from "@/components/tickets/RefundDialog";
import { ReviewPrompt } from "@/components/tickets/ReviewPrompt";
import { Badge } from "@/components/ui/Badge";
import {
  formatLongDate,
  formatTime,
  getEventZone,
} from "@/lib/event-detail-format";
import { downloadTicketPdf } from "@/lib/ticket-pass";
import { ROUTES } from "@/config/navigation";
import { isDemoToken } from "@/lib/data-mode";
import { getRefundEligibility } from "@/lib/refund";
import { canShowQr, isEventOver, REFUND_STATUS_META, ticketBadge, venueLabel } from "@/lib/tickets";
import type { Order, Ticket } from "@/types/ticket";

interface TicketPanelProps {
  ticket: Ticket;
  position: { index: number; total: number } | null;
  now: number;
  /** The booking this ticket belongs to (null when order history is unavailable). */
  order: Order | null;
  /** All tickets of that booking. A refund always covers every one of them. */
  siblings: Ticket[];
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold tracking-wide text-(--es-muted) uppercase">{label}</dt>
      <dd className="mt-0.5 font-semibold [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

function QrPlaceholder({ ticket }: { ticket: Ticket }) {
  const zone = getEventZone({ timezone: ticket.event.timezone ?? "" });
  let icon = <QrIcon className="h-7 w-7" aria-hidden="true" />;
  let title = "QR code not available yet";
  let text = "Your QR code is not ready. Refresh in a moment.";
  if (ticket.status === "CHECKED_IN") {
    icon = <CheckCircle2 className="h-7 w-7" aria-hidden="true" />;
    title = "Used — checked in";
    text = ticket.checkedInAt
      ? `Checked in on ${formatLongDate(ticket.checkedInAt, zone)}, ${formatTime(ticket.checkedInAt, zone)}. This ticket cannot be used again.`
      : "This ticket was already scanned at the gate and cannot be used again.";
  } else if (
    ticket.status === "CANCELLED" ||
    ticket.status === "REFUNDED" ||
    ticket.refundStatus === "APPROVED"
  ) {
    icon = <TicketX className="h-7 w-7" aria-hidden="true" />;
    title =
      ticket.status === "REFUNDED"
        ? "Refunded"
        : ticket.refundStatus === "APPROVED"
          ? "Cancelled — refund approved"
          : "Cancelled";
    text = "This ticket is no longer valid and has no QR code.";
  }
  return (
    <div className="flex h-[222px] w-[222px] shrink-0 flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-(--es-border-btn) bg-(--es-surface-subtle) p-4 text-center text-(--es-muted)">
      {icon}
      <p className="text-sm font-semibold text-(--es-ink)">{title}</p>
      <p className="text-xs">{text}</p>
    </div>
  );
}

export function TicketPanel({ ticket, position, now, order, siblings }: TicketPanelProps) {
  const [downloading, setDownloading] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const zone = getEventZone({ timezone: ticket.event.timezone ?? "" });
  const meta = ticketBadge(ticket);
  const start = ticket.event.startAt;
  const when = start
    ? `${formatLongDate(start, zone)} · ${formatTime(start, zone)}`
    : "Date to be announced";
  const showQr = canShowQr(ticket);
  const over = isEventOver(ticket, now);
  const live = ticket.status === "VALID" || ticket.status === "CHECKED_IN";
  const refundMeta = ticket.refundStatus ? REFUND_STATUS_META[ticket.refundStatus] : null;
  const eligibility = order && live ? getRefundEligibility(order, siblings, now) : null;

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadTicketPdf(ticket);
    } catch {
      toast.error("Could not create the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section aria-labelledby="ticket-panel-title" className="es-card overflow-hidden">
      <div className="flex items-start gap-4 bg-(--es-dark) px-5 py-5 text-white sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/70">
            {position ? `Ticket ${position.index} of ${position.total} · ` : ""}
            {ticket.tierName}
          </p>
          <h2 id="ticket-panel-title" className="mt-1 text-xl font-bold [overflow-wrap:anywhere]">
            {ticket.event.title}
          </h2>
          <p className="mt-1.5 text-[13px] text-white/80">{when}</p>
        </div>
        <Badge variant={meta.variant} className="shrink-0">
          {meta.label}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-6 border-b-2 border-dashed border-(--es-border-divider) p-5 sm:p-6">
        {showQr && ticket.qrToken ? (
          <QrCode
            key={ticket.id}
            value={ticket.qrToken}
            size={200}
            label={`QR code for ticket ${ticket.ticketNumber}`}
          />
        ) : (
          <QrPlaceholder ticket={ticket} />
        )}
        <dl className="grid min-w-[180px] flex-1 grid-cols-2 gap-4 text-sm">
          <Field label="Holder" value={ticket.holderName ?? "—"} />
          <Field label="Ticket ID" value={ticket.ticketNumber} />
          <Field label="Type" value={ticket.tierName} />
          <Field label="Venue" value={venueLabel(ticket)} />
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
        {showQr ? (
          <button
            type="button"
            className="es-btn es-btn-primary"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
        ) : null}
        {ticket.event.id && (
          <Link href={ROUTES.EVENT_DETAIL(ticket.event.id)} className="es-btn es-btn-sm">
            View event
          </Link>
        )}
        <p className="min-w-[200px] flex-1 text-xs leading-relaxed text-(--es-muted)">
          {showQr && isDemoToken(ticket.qrToken)
            ? "DEMO ticket: this QR is sample data and is not valid for entry."
            : showQr
            ? over
              ? "This event has ended. The QR is kept here for your records."
              : "This QR is signed and single-use. Show it at the gate with your screen brightness up."
            : "Only valid tickets have a QR code and a downloadable pass."}
        </p>
      </div>

      {refundMeta && (
        <div className="border-t border-(--es-border-divider) px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={refundMeta.variant}>{refundMeta.label}</Badge>
          </div>
          <p className="mt-2 text-sm text-(--es-muted)">{refundMeta.explanation}</p>
          {ticket.refundStatus === "REJECTED" && order?.refundNote && (
            <p className="mt-1 text-sm [overflow-wrap:anywhere]">
              <b>Organizer&apos;s note:</b> {order.refundNote}
            </p>
          )}
        </div>
      )}

      {eligibility && !(!eligibility.ok && eligibility.code === "existing-request") && (
        <div className="border-t border-(--es-border-divider) px-5 py-4 sm:px-6">
          {eligibility.ok ? (
            <button type="button" className="es-btn es-btn-sm" onClick={() => setRefundOpen(true)}>
              Cancel booking and request refund
            </button>
          ) : (
            <p className="text-sm text-(--es-muted)">
              <b className="text-(--es-ink)">Refund not available.</b> {eligibility.reason}
            </p>
          )}
        </div>
      )}

      {over && live && <ReviewPrompt ticket={ticket} />}

      {refundOpen && order && (
        <RefundDialog order={order} tickets={siblings} onClose={() => setRefundOpen(false)} />
      )}
    </section>
  );
}
