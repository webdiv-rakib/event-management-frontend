const KEY = "eventsphere_pending_payment";

/**
 * The payment gateway sends people back without the booking id, so it is kept
 * in this tab when they leave. It only says which booking to look up: the
 * payment result always comes from the server.
 */
export function rememberPendingPayment(bookingId: string): void {
  try {
    sessionStorage.setItem(KEY, bookingId);
  } catch {
    // Storage is blocked: the result page then links to My Tickets.
  }
}

export function readPendingPayment(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
