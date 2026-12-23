import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Console",
  description: "Platform stats and user management.",
};

export default function AdminPage() {
  return <AdminDashboardClient />;
}
