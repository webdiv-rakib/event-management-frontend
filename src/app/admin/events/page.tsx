import type { Metadata } from "next";
import { EventModerationClient } from "@/components/admin/EventModerationClient";

export const metadata: Metadata = {
  title: "Event Moderation",
  description: "Approve or reject submitted events.",
};

export default function AdminEventsPage() {
  return <EventModerationClient />;
}
