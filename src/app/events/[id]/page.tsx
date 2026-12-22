import type { Metadata } from "next";
import { EventDetailClient } from "@/components/event-detail/EventDetailClient";

export const metadata: Metadata = {
  title: "Event details",
};

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventDetailClient id={id} />;
}
