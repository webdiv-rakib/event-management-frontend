"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthTabs } from "@/components/auth/AuthTabs";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthShell } from "@/components/layout/AuthShell";
import { Badge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { isDemoAuthEnabled, type DemoRole } from "@/lib/demo-auth";
import { getDefaultRouteForRole, type Role } from "@/types";

const HAS_GOOGLE_CLIENT_ID = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
);
const DEMO_ENABLED = isDemoAuthEnabled();

function getSafeRedirect(role: Role, nextUrl: string | null): string {
  if (nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")) {
    return nextUrl;
  }
  return getDefaultRouteForRole(role);
}

function LoginForm() {
  const { login, loginAsDemo, isAuthenticated, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");

  const handleDemoLogin = (role: DemoRole) => {
    const demoUser = loginAsDemo(role);
    if (!demoUser) return;
    toast.success(`Signed in as ${demoUser.name}`);
    router.push(getSafeRedirect(demoUser.role, nextUrl));
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(getSafeRedirect(user.role, nextUrl));
    }
  }, [isAuthenticated, user, nextUrl, router]);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }
    if (!password) {
      errors.password = "Password is required";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const loggedUser = await login(email.trim().toLowerCase(), password);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      router.push(getSafeRedirect(loggedUser.role, nextUrl));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <h1 className="text-[30px] font-bold tracking-[-0.02em] text-[#141826]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-[#5C6370]">
          Sign in to manage bookings, tickets, and events.
        </p>

        <div className="mt-6">
          <AuthTabs active="login" />
        </div>

        {HAS_GOOGLE_CLIENT_ID && (
          <div className="mt-5">
            <GoogleLoginButton
              disabled={submitting}
              onSuccess={(loggedUser) => {
                toast.success(`Welcome, ${loggedUser.name}!`);
                router.push(getSafeRedirect(loggedUser.role, nextUrl));
              }}
            />
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-[#E6E8EC]" />
              <span className="absolute bg-white px-3 text-xs font-medium text-[#8A909B]">
                or with email
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-[13px] font-medium text-[#353B47]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="you@example.com"
              className="es-input"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-[#A80E36]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-[13px] font-medium text-[#353B47]"
              >
                Password
              </label>
              <Link
                href={ROUTES.FORGOT_PASSWORD}
                className="text-xs font-semibold text-[#D61F4E] hover:text-[#A8143A]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                placeholder="Enter your password"
                className="es-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8A909B] hover:text-[#141826]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-[#A80E36]">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="es-btn es-btn-primary h-12 w-full"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="es-card-subtle mt-6 flex items-center justify-between gap-3 p-3.5">
          <div>
            <p className="text-xs font-semibold text-[#141826]">
              Hosting events?
            </p>
            <p className="text-xs text-[#5C6370]">
              Apply for an organizer account on EventSphere.
            </p>
          </div>
          <Link
            href={ROUTES.REGISTER}
            className="shrink-0 text-xs font-semibold text-[#D61F4E] hover:text-[#A8143A]"
          >
            Apply &rarr;
          </Link>
        </div>

        {DEMO_ENABLED && (
          <div className="mt-5 rounded-[12px] border border-dashed border-[#F3B4C4] bg-[#FDE7EC]/35 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#141826]">
                Dev preview login (no backend)
              </p>
              <Badge variant="warning">Dev only</Badge>
            </div>
            <p className="mt-1 text-[11px] text-[#5C6370]">
              Preview protected dashboards locally without running the API
              server. Automatically disabled in production.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin("ORGANIZER")}
                className="es-btn es-btn-sm h-9 px-2 text-xs"
              >
                Organizer
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin("ADMIN")}
                className="es-btn es-btn-sm h-9 px-2 text-xs"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin("ATTENDEE")}
                className="es-btn es-btn-sm h-9 px-2 text-xs"
              >
                Attendee
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <PageLoader label="Loading sign in..." />
        </AuthShell>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
