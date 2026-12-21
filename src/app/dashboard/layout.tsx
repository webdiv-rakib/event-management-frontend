import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <WorkspaceShell variant="attendee">{children}</WorkspaceShell>
    </ProtectedRoute>
  );
}
