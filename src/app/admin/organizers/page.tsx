import type { Metadata } from "next";
import { OrganizerApprovalsClient } from "@/components/admin/OrganizerApprovalsClient";

export const metadata: Metadata = {
  title: "Organizer Approvals",
  description: "Review and approve organizer applications.",
};

export default function AdminOrganizersPage() {
  return <OrganizerApprovalsClient />;
}
