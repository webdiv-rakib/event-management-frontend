"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Building2, Check, Eye, EyeOff, Loader2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { AuthTabs } from "@/components/auth/AuthTabs";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthShell } from "@/components/layout/AuthShell";
import { PageLoader } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/format";
import { authService } from "@/services/auth.service";
import { getDefaultRouteForRole } from "@/types";

const HAS_GOOGLE_CLIENT_ID = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
);

type AccountType = "ATTENDEE" | "ORGANIZER";

interface RegisterErrors {
  name?: string;
  organizationName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated } = useAuth();

  const paramRole = searchParams.get("role")?.toLowerCase();
  const initialRole: AccountType =
    paramRole === "organizer" ? "ORGANIZER" : "ATTENDEE";

  const [selectedRole, setSelectedRole] = useState<{
    param: string | undefined;
    value: AccountType;
  } | null>(null);
  const accountType: AccountType =
    selectedRole && selectedRole.param === paramRole
      ? selectedRole.value
      : initialRole;
  const setAccountType = (value: AccountType) =>
    setSelectedRole({ param: paramRole, value });
  const [name, setName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [isAuthenticated, user, router]);

  const isOrganizer = accountType === "ORGANIZER";

  const passwordRules = [
    {
      label: "8–32 characters",
      valid: password.length >= 8 && password.length <= 32,
    },
    { label: "Uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "Lowercase letter", valid: /[a-z]/.test(password) },
    { label: "Number", valid: /[0-9]/.test(password) },
    { label: "Special symbol", valid: /[^A-Za-z0-9]/.test(password) },
  ];

  const validate = () => {
    const errors: RegisterErrors = {};
    const trimmedName = name.trim();
    const trimmedOrg = organizationName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.name = "Name must be between 2 and 100 characters";
    }
    if (isOrganizer && (trimmedOrg.length < 2 || trimmedOrg.length > 180)) {
      errors.organizationName =
        "Organization name must be between 2 and 180 characters";
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }
    if (trimmedPhone && (trimmedPhone.length < 6 || trimmedPhone.length > 20)) {
      errors.phone = "Phone must be between 6 and 20 characters";
    }
    if (!passwordRules.every((rule) => rule.valid)) {
      errors.password = "Please meet all password requirements below";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedOrg = organizationName.trim();

    setSubmitting(true);
    try {
      await authService.register({
        name: name.trim(),
        email: normalizedEmail,
        password,
        role: accountType,
        ...(isOrganizer ? { organizationName: trimmedOrg } : {}),
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
      toast.success("Verification OTP sent to your email!");
      router.push(
        `${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(normalizedEmail)}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Registration failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <h1 className="text-[30px] font-bold tracking-[-0.02em] text-(--es-ink)">
          {isOrganizer ? "Apply as organizer" : "Create account"}
        </h1>
        <p className="mt-1.5 text-sm text-(--es-muted)">
          {isOrganizer
            ? "Create your organizer account and organization profile to host events."
            : "Join EventSphere to discover events and get instant QR passes."}
        </p>

        <div className="mt-6">
          <AuthTabs active="register" />
        </div>

        {/* Account type selector */}
        <div
          role="radiogroup"
          aria-label="Account type"
          className="mt-5 grid grid-cols-2 gap-2.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!isOrganizer}
            onClick={() => {
              setAccountType("ATTENDEE");
              setFieldErrors((prev) => ({
                ...prev,
                organizationName: undefined,
              }));
            }}
            className={cn(
              "flex items-center justify-center gap-2 rounded-[10px] border px-3 py-2.5 text-sm font-semibold transition",
              !isOrganizer
                ? "border-(--es-primary) bg-(--es-rose-soft) text-(--es-ink)"
                : "border-(--es-border-control) bg-(--es-surface) text-(--es-secondary) hover:bg-(--es-surface-subtle)"
            )}
          >
            <UserIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Attendee</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isOrganizer}
            onClick={() => setAccountType("ORGANIZER")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-[10px] border px-3 py-2.5 text-sm font-semibold transition",
              isOrganizer
                ? "border-(--es-primary) bg-(--es-rose-soft) text-(--es-ink)"
                : "border-(--es-border-control) bg-(--es-surface) text-(--es-secondary) hover:bg-(--es-surface-subtle)"
            )}
          >
            <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Organizer</span>
          </button>
        </div>

        {HAS_GOOGLE_CLIENT_ID && !isOrganizer && (
          <div className="mt-5">
            <GoogleLoginButton
              text="signup_with"
              disabled={submitting}
              onSuccess={(loggedUser) => {
                toast.success(`Welcome, ${loggedUser.name}!`);
                router.push(getDefaultRouteForRole(loggedUser.role));
              }}
            />
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-(--es-border)" />
              <span className="absolute bg-(--es-surface) px-3 text-xs font-medium text-(--es-subtle)">
                or with email
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="register-name"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              placeholder="Your full name"
              className="es-input"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                {fieldErrors.name}
              </p>
            )}
          </div>

          {isOrganizer && (
            <div>
              <label
                htmlFor="register-org-name"
                className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
              >
                Organization name
              </label>
              <input
                id="register-org-name"
                type="text"
                autoComplete="organization"
                value={organizationName}
                onChange={(e) => {
                  setOrganizationName(e.target.value);
                  if (fieldErrors.organizationName) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      organizationName: undefined,
                    }));
                  }
                }}
                placeholder="e.g. Dhaka Tech Community"
                className="es-input"
              />
              {fieldErrors.organizationName ? (
                <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                  {fieldErrors.organizationName}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-(--es-muted)">
                  Your organization will be submitted for admin approval after
                  email verification.
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="register-email"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              Email
            </label>
            <input
              id="register-email"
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
              <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              Phone <span className="text-(--es-subtle)">(optional)</span>
            </label>
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) {
                  setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }
              }}
              placeholder="01XXXXXXXXX"
              className="es-input"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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
                placeholder="Create a strong password"
                className="es-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-(--es-subtle) hover:text-(--es-ink)"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-(--es-danger-text)">
                {fieldErrors.password}
              </p>
            )}

            <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1">
              {passwordRules.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-center gap-1.5 text-[11px] font-medium ${
                    rule.valid ? "text-(--es-success-text)" : "text-(--es-subtle)"
                  }`}
                >
                  <Check
                    className={`h-3 w-3 shrink-0 ${
                      rule.valid ? "text-(--es-success-dot)" : "text-(--es-subtle)"
                    }`}
                  />
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="es-btn es-btn-primary h-12 w-full"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? "Sending OTP..."
              : isOrganizer
                ? "Apply as organizer"
                : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-(--es-muted)">
          Already have an account?{" "}
          <Link
            href={ROUTES.LOGIN}
            className="font-semibold text-(--es-link) hover:text-(--es-link-hover)"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <PageLoader label="Loading registration..." />
        </AuthShell>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
