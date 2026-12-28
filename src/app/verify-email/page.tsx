"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/layout/AuthShell";
import { PageLoader } from "@/components/ui/StateViews";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/auth.service";
import { getDefaultRouteForRole } from "@/types";

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { completeSession } = useAuth();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedOtp = otp.trim();

    if (!/^\d{6}$/.test(trimmedOtp)) {
      toast.error("Please enter a valid 6-digit OTP");
      return;
    }

    setVerifying(true);
    try {
      const res = await authService.verifyEmail({
        email: normalizedEmail,
        otp: trimmedOtp,
      });

      const loggedUser = await completeSession(res.data);
      toast.success("Email verified! Welcome to EventSphere.");
      router.push(getDefaultRouteForRole(loggedUser.role));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Verification failed"
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email first");
      return;
    }
    setResending(true);
    try {
      await authService.resendOtp({ email: email.trim().toLowerCase() });
      toast.success("New OTP sent to your email");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to resend OTP"
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-(--es-rose-soft) text-(--es-primary)">
          <MailCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-[30px] font-bold tracking-[-0.02em] text-(--es-ink)">
          Verify your email
        </h1>
        <p className="mt-1.5 text-sm text-(--es-muted)">
          Enter the 6-digit OTP sent to your inbox to activate your account.
        </p>

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="verify-email"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              Email
            </label>
            <input
              id="verify-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="es-input"
            />
          </div>

          <div>
            <label
              htmlFor="verify-otp"
              className="mb-1.5 block text-[13px] font-medium text-(--es-label)"
            >
              6-digit OTP
            </label>
            <input
              id="verify-otp"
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

          <button
            type="submit"
            disabled={verifying}
            className="es-btn es-btn-primary h-12 w-full"
          >
            {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
            {verifying ? "Verifying..." : "Verify & continue"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={resending}
            onClick={() => void handleResend()}
            className="font-semibold text-(--es-link) hover:text-(--es-link-hover) disabled:opacity-50"
          >
            {resending ? "Sending..." : "Resend OTP"}
          </button>
          <Link
            href={ROUTES.LOGIN}
            className="font-medium text-(--es-muted) hover:text-(--es-ink)"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <PageLoader label="Loading verification..." />
        </AuthShell>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  );
}
