import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1240px] px-4 py-10">
          <div className="h-72 animate-pulse rounded-[20px] bg-(--es-track)" role="status" aria-label="Loading checkout" />
        </div>
      }
    >
      <CheckoutClient />
    </Suspense>
  );
}
