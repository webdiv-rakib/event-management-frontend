import type { Metadata } from "next";
import { MyTicketsClient } from "@/components/tickets/MyTicketsClient";

export const metadata: Metadata = {
  title: "My tickets",
  robots: { index: false },
};

export default function MyTicketsPage() {
  return <MyTicketsClient />;
}
