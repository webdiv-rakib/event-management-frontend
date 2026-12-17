"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LayoutDashboard,
  Shield,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { API_BASE_URL, API_ORIGIN } from "@/lib/api";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "MyApp";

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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Next.js 16 + Tailwind v4 Starter
          </span>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
              health === "online"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : health === "offline"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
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
                : `${health === "online" ? "Backend Connected" : "Backend Offline"} (${API_ORIGIN})`}
            </span>
          </div>
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Welcome to {APP_NAME}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-slate-600">
          Your frontend starter pack is ready for local development and Docker
          deployment. It comes pre-wired with JWT + Cookie auth, automatic
          token refresh, email OTP verification, Google Sign-In support, and
          role-guarded pages paired to{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-800">
            {API_BASE_URL}
          </code>
          .
        </p>

        {healthMessage && (
          <p className="mt-2 text-xs text-slate-500">
            Health response: <span className="font-mono">{healthMessage}</span>
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-500"
              >
                <LayoutDashboard className="h-4 w-4" />
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <Shield className="h-4 w-4 text-indigo-600" />
                  Admin Panel
                </Link>
              )}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-500"
              >
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Complete Auth Flow
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Login, Register with 6-digit email OTP, Forgot/Reset Password, and
            automatic 401 refresh-token retry out of the box.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Protected Dashboard
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Ready-to-use profile update and change-password page wrapped in{" "}
            <code className="text-xs font-semibold">ProtectedRoute</code>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Shield className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Role-Based Admin
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Role-guarded <code className="text-xs font-semibold">/admin</code>{" "}
            starter screen for searching users and toggling account status.
          </p>
        </div>
      </div>
    </div>
  );
}
