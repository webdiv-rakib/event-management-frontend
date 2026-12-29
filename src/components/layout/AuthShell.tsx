import Link from "next/link";
import { QrCode, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface AuthShellProps {
  children: React.ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-(--es-bg-public) p-3.5">
      <div className="grid min-h-[calc(100vh-28px)] gap-3.5 lg:grid-cols-2 lg:items-start">
        {/* Left Auth Form Panel */}
        <section className="flex min-h-[calc(100vh-28px)] flex-col justify-between rounded-[20px] border border-(--es-border) bg-(--es-surface) px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <div className="flex items-center justify-between gap-4">
            <Logo href="/" />
            <ThemeToggle />
          </div>

          <div className="mx-auto my-10 w-full max-w-[420px]">{children}</div>

          <p className="text-center text-xs text-(--es-muted)">
            By continuing, you agree to EventSphere&apos;s{" "}
            <Link
              href="/#terms"
              className="font-medium text-(--es-link) hover:text-(--es-link-hover)"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/#privacy"
              className="font-medium text-(--es-link) hover:text-(--es-link-hover)"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        {/* Right Brand Preview Panel */}
        <aside className="hidden items-center justify-center rounded-[20px] border border-(--es-rose-border) bg-(--es-rose-soft) p-14 lg:sticky lg:top-3.5 lg:flex lg:h-[calc(100vh-28px)]">
          <div className="w-full max-w-[380px]">
            <div className="rounded-[20px] border border-(--es-border) bg-(--es-surface) p-6 shadow-[0_30px_60px_rgba(168,14,54,0.15)]">
              <div className="flex items-center justify-between">
                <Badge variant="success" pulseDot>
                  Valid pass
                </Badge>
                <span className="font-mono text-xs font-semibold text-(--es-muted)">
                  #ES-2027-049
                </span>
              </div>

              <h3 className="mt-4 text-[18px] font-bold tracking-[-0.01em] text-(--es-ink)">
                Dhaka Tech Summit 2027
              </h3>
              <p className="mt-1 text-xs text-(--es-muted)">
                Sat, May 16 &middot; 9:00 AM &middot; Bangabandhu IC Centre
              </p>

              <div className="my-5 border-t border-dashed border-(--es-border)" />

              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[14px] border border-(--es-border) bg-(--es-surface-subtle) text-(--es-ink)">
                  <QrCode className="h-12 w-12" />
                </div>
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-(--es-ink)">VIP All-Access</p>
                  <p className="text-(--es-muted)">Gate A &middot; Instant scan</p>
                  <p className="inline-flex items-center gap-1 pt-1 font-medium text-(--es-success-text)">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Signed QR token
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center">
              <h2 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
                No paper. No queue.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-(--es-secondary)">
                Book verified tickets with real-time seat locking, instant QR
                passes, and fast venue check-in.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
