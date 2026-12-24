import type { Metadata } from "next";
import { AiAssistantClient } from "@/components/organizer/AiAssistantClient";

export const metadata: Metadata = {
  title: "AI Assistant",
  description: "AI-generated event descriptions and attendee feedback summaries.",
};

export default function OrganizerAiAssistantPage() {
  return <AiAssistantClient />;
}
