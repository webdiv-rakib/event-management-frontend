# Demo data mode

Optional sample data so the attendee pages (Home, All events, Event details,
Checkout, Payment results, My Tickets, reviews, refunds) can be shown before the
backend is ready.

## How it is switched

`src/lib/data-mode.ts` decides, per area (events / booking):

1. API flag `"true"` -> real API (`NEXT_PUBLIC_EVENTS_API_ENABLED`, `NEXT_PUBLIC_BOOKING_API_ENABLED`)
2. else `NEXT_PUBLIC_DEMO_DATA=true` -> demo data from this folder
3. else -> nothing (the normal empty states)

Only the services (`src/services/*.service.ts`) look at the source. They load
`@/demo/api` with a dynamic `import()` only when the source is `demo`.
Demo changes (purchases, reviews, refund requests) are kept in sessionStorage.

## What is in here

- `seed.ts`  fictional events (dates relative to today) and reviews
- `store.ts` sessionStorage-backed state
- `api.ts`   the demo "backend": same raw shapes as the assumed API

Demo QR values start with `DEMO-NOT-VALID:` and demo PDF passes are stamped DEMO.

## How to remove it later

1. Delete the `src/demo/` folder.
2. In `src/lib/data-mode.ts`: remove `demoOn()`, the `"demo"` branches and
   `DEMO_TOKEN_PREFIX` / `isDemoToken`.
3. In the services remove the `if (... === "demo") { ... import("@/demo/api") ... }`
   blocks: `public-event.service.ts`, `booking.service.ts` (plus the
   `publicEventService` import), `ticket.service.ts`, `review.service.ts`.
4. Delete `src/components/ui/DemoLabel.tsx` and its uses (Home page, EventsPageClient,
   EventDetailClient, CheckoutClient, PaymentSuccess, PaymentFail, MyTicketsClient).
5. In `src/lib/ticket-pass.ts` and `src/components/tickets/TicketPanel.tsx` remove the
   `isDemoToken` branches.
6. Remove `NEXT_PUBLIC_DEMO_DATA` from `.env.example` and `.env.local`.

`grep -rn "demo" src` should then only show the unrelated dev demo login.
