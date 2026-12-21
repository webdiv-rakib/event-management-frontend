"use client";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import type { Role } from "@/types";

interface RoleGuardProps {
  allowedRoles: Role[];
  redirectTo?: string;
  children: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  redirectTo,
  children,
}: RoleGuardProps) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles} redirectTo={redirectTo}>
      {children}
    </ProtectedRoute>
  );
}

export function OrganizerRoute({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["ORGANIZER", "ADMIN", "SUPER_ADMIN"]}>
      {children}
    </RoleGuard>
  );
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["ADMIN", "SUPER_ADMIN"]}>{children}</RoleGuard>
  );
}

export function AttendeeRoute({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard
      allowedRoles={["ATTENDEE", "ORGANIZER", "ADMIN", "SUPER_ADMIN", "USER"]}
    >
      {children}
    </RoleGuard>
  );
}
