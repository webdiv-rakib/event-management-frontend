import type { Metadata } from "next";
import { AdminRefundsClient } from "@/components/admin/AdminRefundsClient";

export const metadata: Metadata = {
  title: "Refund requests | Admin",
  description: "Review, approve, reject, and process attendee refund requests.",
};

export default function AdminRefundsPage() {
  return <AdminRefundsClient />;
}
