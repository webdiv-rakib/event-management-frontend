import { ChevronRight, Ticket as TicketIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatDayTime, getEventZone } from "@/lib/event-detail-format";
import { cn } from "@/lib/format";
import { REFUND_STATUS_META, ticketBadge, venueLabel } from "@/lib/tickets";
import type { Ticket } from "@/types/ticket";

interface TicketListItemProps {
  ticket: Ticket;
  selected: boolean;
  onSelect: () => void;
}

export function TicketListItem({ ticket, selected, onSelect }: TicketListItemProps) {
  const zone = getEventZone({ timezone: ticket.event.timezone ?? "" });
  const meta = ticketBadge(ticket);
  const extra =
    ticket.refundStatus === "PENDING" || ticket.refundStatus === "REJECTED"
      ? REFUND_STATUS_META[ticket.refundStatus]
      : null;
  const when = ticket.event.startAt ? formatDayTime(ticket.event.startAt, zone) : "Date to be announced";
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3.5 rounded-[14px] border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)",
        selected
          ? "border-(--es-primary) bg-(--es-rose-soft)"
          : "border-(--es-border) bg-(--es-surface) hover:bg-(--es-surface-subtle)"
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] bg-(--es-blue-soft) text-(--es-blue)"
      >
        <TicketIcon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold [overflow-wrap:anywhere]">{ticket.event.title}</span>
        <span className="mt-0.5 block text-[13px] text-(--es-muted) [overflow-wrap:anywhere]">
          {when} · {venueLabel(ticket)}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="es-chip">{ticket.tierName}</span>
          <Badge variant={meta.variant}>{meta.label}</Badge>
          {extra && <Badge variant={extra.variant}>{extra.label}</Badge>}
        </span>
      </span>
      <ChevronRight className="h-[18px] w-[18px] shrink-0 text-(--es-muted)" aria-hidden="true" />
    </button>
  );
}
