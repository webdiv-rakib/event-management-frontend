"use client";

// FE-08 (Mohiuddin): Replace with full EventSphere marketplace Home page
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  LayoutDashboard,
  Shield,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { API_BASE_URL, API_ORIGIN } from "@/lib/api";

type HealthState = "checking" | "online" | "offline";

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [health, setHealth] = useState<HealthState>("checking");
  const [healthMessage, setHealthMessage] = useState<string>("");

  useEffect(() => {
    let active = true;
    fetch(`${API_ORIGIN}/health`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Unhealthy");
        const json = (await res.json()) as { message?: string };
        if (!active) return;
        setHealth("online");
        setHealthMessage(json.message || "API is healthy");
      })
      .catch(() => {
        if (!active) return;
        setHealth("offline");
        setHealthMessage("Backend server not reachable");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="rounded-[20px] border border-[#E6E8EC] bg-white p-7 sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="danger">EventSphere &middot; FE-01 Foundation</Badge>

          <Badge
            variant={
              health === "online"
                ? "success"
                : health === "offline"
                  ? "danger"
                  : "neutral"
            }
            pulseDot={health === "online"}
          >
            {health === "online" ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : health === "offline" ? (
              <XCircle className="h-3.5 w-3.5" />
            ) : (
              <Activity className="h-3.5 w-3.5 animate-pulse" />
            )}
            <span>
              {health === "checking"
                ? "Checking backend..."
                : `${health === "online" ? "Backend connected" : "Backend offline"} (${API_ORIGIN})`}
            </span>
          </Badge>
        </div>

        <h1 className="mt-6 max-w-3xl text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-[#141826] sm:text-[52px]">
          Find events worth showing up for.
        </h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-[1.6] text-[#5C6370]">
          EventSphere design tokens, App Router layouts, and workspace shells are
          configured and paired to{" "}
          <code className="rounded-md border border-[#E1E4E8] bg-[#FAFAFB] px-1.5 py-0.5 font-mono text-xs text-[#141826]">
            {API_BASE_URL}
          </code>
          .
        </p>

        {healthMessage && (
          <p className="mt-2 text-xs text-[#5C6370]">
            Health response: <span className="font-mono">{healthMessage}</span>
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={ROUTES.ORGANIZER_DASHBOARD}
            className="es-btn es-btn-primary"
          >
            <LayoutDashboard className="h-4 w-4" />
            Organizer workspace
            <ArrowRight className="h-4 w-4" />
          </Link>

          {isAuthenticated ? (
            <>
              <Link href={ROUTES.DASHBOARD} className="es-btn">
                Attendee dashboard
              </Link>
              {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                <Link href={ROUTES.ADMIN_DASHBOARD} className="es-btn">
                  <Shield className="h-4 w-4 text-[#E8194F]" />
                  Admin console
                </Link>
              )}
            </>
          ) : (
            <>
              <Link href={ROUTES.LOGIN} className="es-btn">
                Sign in
              </Link>
              <Link href={ROUTES.REGISTER} className="es-btn">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="es-card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FDE7EC] text-[#E8194F]">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-[16px] font-semibold text-[#141826]">
            Shared Workspace Shell
          </h2>
          <p className="mt-1.5 text-sm text-[#5C6370]">
            Collapsible sidebar, breadcrumbs, notification bar, and role configs
            for Organizer, Attendee, Admin, and Super Admin.
          </p>
        </div>

        <div className="es-card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8EFFE] text-[#2952CC]">
            <CalendarPlus className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-[16px] font-semibold text-[#141826]">
            Modular Route Structure
          </h2>
          <p className="mt-1.5 text-sm text-[#5C6370]">
            Centralized routes, navigation config, loading/error states, and
            empty-state components ready for parallel feature work.
          </p>
        </div>

        <div className="es-card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E5F5EC] text-[#0B6635]">
            <Shield className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-[16px] font-semibold text-[#141826]">
            Split Auth Shell Ready
          </h2>
          <p className="mt-1.5 text-sm text-[#5C6370]">
            Reusable 2-panel EventSphere AuthShell prepared for Login, Register,
            and role-aware navigation in FE-03.
          </p>
        </div>
      </div>
    </div>
  );
}
