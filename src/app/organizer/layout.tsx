import { OrganizerRoute } from "@/components/auth/RoleGuard";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <OrganizerRoute>
      <WorkspaceShell variant="organizer">{children}</WorkspaceShell>
    </OrganizerRoute>
  );
}
