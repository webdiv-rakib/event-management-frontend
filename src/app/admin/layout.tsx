import { AdminRoute } from "@/components/auth/RoleGuard";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminRoute>
      <WorkspaceShell variant="admin">{children}</WorkspaceShell>
    </AdminRoute>
  );
}
