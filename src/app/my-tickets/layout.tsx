import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

/** /my-tickets is a bare route in AppShell, so it brings the attendee workspace shell itself. */
export default function MyTicketsLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <WorkspaceShell variant="attendee">{children}</WorkspaceShell>
    </ProtectedRoute>
  );
}
