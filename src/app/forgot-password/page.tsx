"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/layout/AuthShell";
import { ROUTES } from "@/config/navigation";
import { authService } from "@/services/auth.service";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    setSubmitting(true);
    try {
      await authService.forgotPassword({ email: normalizedEmail });
      toast.success("Password reset OTP sent to your email");
      setStep("reset");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send reset OTP"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.resetPassword({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });
      toast.success("Password reset successfully! Please sign in.");
      router.push(ROUTES.LOGIN);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reset password"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-(--es-rose-soft) text-(--es-primary)">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-[30px] font-bold tracking-[-0.02em] text-(--es-ink)">
          Reset password
        </h1>
        <p className="mt-1.5 text-sm text-(--es-muted)">
          {step === "request"
            ? "Enter your account email to receive a 6-digit reset OTP."
            : `Enter the OTP sent to ${email} and choose a new password.`}
        </p>

        {step === "request" ? (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
              >
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="es-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="es-btn es-btn-primary h-12 w-full"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Sending OTP..." : "Send reset OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-otp"
                className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
              >
                6-digit OTP
              </label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="es-input text-center font-mono text-lg tracking-[0.35em]"
              />
            </div>

            <div>
              <label
                htmlFor="reset-password"
                className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
              >
                New password
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={8}
                maxLength={32}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
                className="es-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="es-btn es-btn-primary h-12 w-full"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Updating..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-(--es-muted)">
          Remember your password?{" "}
          <Link
            href={ROUTES.LOGIN}
            className="font-semibold text-(--es-link) hover:text-(--es-link-hover)"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
