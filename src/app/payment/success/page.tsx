import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentSuccess } from "@/components/payment/PaymentSuccess";

export const metadata: Metadata = {
  title: "Payment confirmation",
  robots: { index: false },
};

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[640px] px-4 py-10">
          <div className="h-48 animate-pulse rounded-[20px] bg-(--es-track)" role="status" aria-label="Loading" />
        </div>
      }
    >
      <PaymentSuccess />
    </Suspense>
  );
}
