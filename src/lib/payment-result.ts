/**
 * The `reason` query value on /payment/fail comes from the gateway redirect and
 * can be anything. It is only ever used as a lookup key: the text shown to the
 * user is always one of our own messages below, never the raw value.
 */
export type FailureKind = "failed" | "cancelled";

export interface FailureInfo {
  kind: FailureKind;
  title: string;
  message: string;
}

const CANCELLED: FailureInfo = {
  kind: "cancelled",
  title: "Payment cancelled",
  message: "You cancelled the payment, so you have not been charged.",
};

const FAILED: FailureInfo = {
  kind: "failed",
  title: "Payment failed",
  message: "We could not complete your payment. You have not been charged for this attempt.",
};

const KNOWN_REASONS: Record<string, FailureInfo> = {
  cancelled: CANCELLED,
  canceled: CANCELLED,
  cancel: CANCELLED,
  user_cancelled: CANCELLED,
  failed: FAILED,
  failure: FAILED,
  declined: {
    kind: "failed",
    title: "Payment declined",
    message: "Your payment was declined. Try another payment method or contact your bank.",
  },
  insufficient_funds: {
    kind: "failed",
    title: "Payment declined",
    message: "Your payment method did not have enough balance. Try another payment method.",
  },
  timeout: {
    kind: "failed",
    title: "Payment timed out",
    message: "The payment took too long to complete. You have not been charged for this attempt.",
  },
  expired: {
    kind: "failed",
    title: "Payment timed out",
    message: "The payment took too long to complete. You have not been charged for this attempt.",
  },
  error: FAILED,
};

export function describeFailure(reason: string | null): FailureInfo {
  const key = (reason ?? "").trim().toLowerCase().slice(0, 40);
  return Object.hasOwn(KNOWN_REASONS, key) ? KNOWN_REASONS[key] : FAILED;
}
