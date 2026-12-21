import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceShell variant="organizer">{children}</WorkspaceShell>;
}
