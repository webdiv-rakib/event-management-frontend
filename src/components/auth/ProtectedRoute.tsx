"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getDefaultRouteForRole, type Role } from "@/types";

export interface ProtectedRouteProps {
  allowedRoles?: Role[];
  redirectTo?: string;
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  redirectTo,
  children,
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const target =
        redirectTo || `/login?next=${encodeURIComponent(pathname || "/")}`;
      router.replace(target);
    }
  }, [isLoading, isAuthenticated, pathname, redirectTo, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-(--es-muted)">
        <Loader2 className="h-8 w-8 animate-spin text-(--es-primary)" />
        <p className="text-sm font-medium">Checking your session...</p>
      </div>
    );
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto my-16 max-w-md rounded-[20px] border border-(--es-border) bg-(--es-surface) p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-(--es-danger-bg) text-(--es-danger-text)">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-[20px] font-bold tracking-[-0.01em] text-(--es-ink)">
          Access restricted
        </h1>
        <p className="mt-2 text-sm text-(--es-muted)">
          Your account role (
          <span className="font-semibold text-(--es-ink)">{user.role}</span>)
          does not have permission to view this page.
        </p>
        <Link
          href={getDefaultRouteForRole(user.role)}
          className="es-btn es-btn-primary mt-6"
        >
          Go to your dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
