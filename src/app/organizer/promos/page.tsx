import type { Metadata } from "next";
import { OrganizerPromosClient } from "@/components/organizer/OrganizerPromosClient";

export const metadata: Metadata = {
  title: "Promo Codes",
  description: "Create and manage organizer discount promo codes.",
};

export default function OrganizerPromosPage() {
  return <OrganizerPromosClient />;
}
