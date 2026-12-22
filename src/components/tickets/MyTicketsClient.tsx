"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CalendarClock, Search, Ticket as TicketIcon } from "lucide-react";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { OrderHistory } from "@/components/tickets/OrderHistory";
import { TicketListItem } from "@/components/tickets/TicketListItem";
import { TicketPanel } from "@/components/tickets/TicketPanel";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useNow } from "@/hooks/useNow";
import { useMyOrders, useMyTickets } from "@/hooks/useTickets";
import { cn } from "@/lib/format";
import { groupTickets, ticketPosition, TICKET_TABS, withRefunds, type TicketTab } from "@/lib/tickets";
import { isBookingAvailable } from "@/lib/data-mode";

const EMPTY_COPY: Record<TicketTab, { title: string; description: string }> = {
  upcoming: {
    title: "No upcoming tickets",
    description: "When you book an event, your QR pass will show up here.",
  },
  past: {
    title: "No past tickets",
    description: "Tickets for events that have ended will be kept here.",
  },
  cancelled: {
    title: "No cancelled tickets",
    description: "Cancelled or refunded tickets will be listed here.",
  },
};

function Heading() {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-[28px] font-bold tracking-tight">My tickets</h1>
        <p className="mt-1 text-sm text-(--es-muted)">Your QR passes and orders in one place.</p>
      </div>
      <Link href={ROUTES.EVENTS} className="es-btn">
        <Search className="h-4 w-4" aria-hidden="true" />
        Find events
      </Link>
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-4 pt-6 pb-10 sm:px-6 lg:px-9">
      <DemoLabel areas={["events", "booking"]} bare />
      {children}
    </div>
  );
}

export function MyTicketsClient() {
  const enabled = isBookingAvailable();
  const tickets = useMyTickets();
  const orders = useMyOrders();
  const { isError, refetch } = tickets;
  // Wait for order history too: it carries the refund state that decides whether a QR may show.
  const isPending = tickets.isPending || orders.isPending;
  const data = useMemo(() => withRefunds(tickets.data ?? [], orders.data), [tickets.data, orders.data]);
  const now = useNow(60000);
  const [tab, setTab] = useState<TicketTab>("upcoming");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const tabRefs = useRef<Partial<Record<TicketTab, HTMLButtonElement | null>>>({});

  const groups = useMemo(() => groupTickets(data, now), [data, now]);
  const list = groups[tab];
  const selected = list.find((t) => t.id === selectedId) ?? list[0] ?? null;

  if (!enabled) {
    return (
      <Frame>
        <Heading />
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" />}
          title="Your tickets will appear here"
          description="Ticket booking is not available yet. You can still browse events."
          actionLabel="Browse all events"
          actionHref={ROUTES.EVENTS}
        />
      </Frame>
    );
  }

  const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    const last = TICKET_TABS.length - 1;
    let next = index;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    const target = TICKET_TABS[next];
    setTab(target.id);
    tabRefs.current[target.id]?.focus();
  };

  return (
    <Frame>
      <Heading />

      {isPending ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading your tickets">
          <div className="h-10 w-72 max-w-full animate-pulse rounded-full bg-(--es-track)" />
          <div className="h-72 animate-pulse rounded-[20px] bg-(--es-track)" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load your tickets"
          message="Please check your connection and try again."
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div role="tablist" aria-label="Ticket groups" className="mb-5 flex flex-wrap gap-1">
            {TICKET_TABS.map((t, index) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tickets-tab-${t.id}`}
                  aria-selected={active}
                  aria-controls="tickets-tabpanel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => onTabKeyDown(e, index)}
                  className={cn(
                    "es-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)",
                    active && "es-pill-active"
                  )}
                >
                  {t.label} ({groups[t.id].length})
                </button>
              );
            })}
          </div>

          <div id="tickets-tabpanel" role="tabpanel" aria-labelledby={`tickets-tab-${tab}`}>
            {list.length === 0 || !selected ? (
              <EmptyState
                icon={<TicketIcon className="h-5 w-5" />}
                title={EMPTY_COPY[tab].title}
                description={EMPTY_COPY[tab].description}
                actionLabel={tab === "upcoming" ? "Browse all events" : undefined}
                actionHref={tab === "upcoming" ? ROUTES.EVENTS : undefined}
              />
            ) : (
              <div className="flex flex-wrap items-start gap-6">
                <ul className="flex min-w-0 flex-[1_1_340px] flex-col gap-3" aria-label="Tickets">
                  {list.map((ticket) => (
                    <li key={ticket.id}>
                      <TicketListItem
                        ticket={ticket}
                        selected={ticket.id === selected.id}
                        onSelect={() => setSelectedId(ticket.id)}
                      />
                    </li>
                  ))}
                </ul>
                <div className="min-w-0 flex-[1_1_420px]">
                  <TicketPanel
                    ticket={selected}
                    position={ticketPosition(selected, data)}
                    now={now}
                    order={
                      selected.bookingId
                        ? (orders.data?.find((o) => o.id === selected.bookingId) ?? null)
                        : null
                    }
                    siblings={
                      selected.bookingId ? data.filter((t) => t.bookingId === selected.bookingId) : [selected]
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <OrderHistory />
    </Frame>
  );
}
