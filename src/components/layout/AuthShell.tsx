import Link from "next/link";
import { QrCode, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Badge } from "@/components/ui/Badge";

interface AuthShellProps {
  children: React.ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F7F7F8] p-3.5">
      <div className="grid min-h-[calc(100vh-28px)] gap-3.5 lg:grid-cols-2">
        {/* Left Auth Form Panel */}
        <section className="flex flex-col justify-between rounded-[20px] border border-[#E6E8EC] bg-white px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <div>
            <Logo href="/" />
          </div>

          <div className="mx-auto my-10 w-full max-w-[420px]">{children}</div>

          <p className="text-center text-xs text-[#5C6370]">
            By continuing, you agree to EventSphere&apos;s{" "}
            <Link
              href="/#terms"
              className="font-medium text-[#D61F4E] hover:text-[#A8143A]"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/#privacy"
              className="font-medium text-[#D61F4E] hover:text-[#A8143A]"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        {/* Right Brand Preview Panel */}
        <aside className="hidden items-center justify-center rounded-[20px] bg-[#FDE7EC] p-14 lg:flex">
          <div className="w-full max-w-[380px]">
            <div className="rounded-[20px] bg-white p-6 shadow-[0_30px_60px_rgba(168,14,54,0.15)]">
              <div className="flex items-center justify-between">
                <Badge variant="success" pulseDot>
                  Valid pass
                </Badge>
                <span className="font-mono text-xs font-semibold text-[#5C6370]">
                  #ES-2027-049
                </span>
              </div>

              <h3 className="mt-4 text-[18px] font-bold tracking-[-0.01em] text-[#141826]">
                Dhaka Tech Summit 2027
              </h3>
              <p className="mt-1 text-xs text-[#5C6370]">
                Sat, May 16 &middot; 9:00 AM &middot; Bangabandhu IC Centre
              </p>

              <div className="my-5 border-t border-dashed border-[#E6E8EC]" />

              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[14px] border border-[#E6E8EC] bg-[#FAFAFB] text-[#141826]">
                  <QrCode className="h-12 w-12" />
                </div>
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-[#141826]">VIP All-Access</p>
                  <p className="text-[#5C6370]">Gate A &middot; Instant scan</p>
                  <p className="inline-flex items-center gap-1 pt-1 font-medium text-[#0B6635]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Signed QR token
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center">
              <h2 className="text-[28px] font-bold tracking-[-0.02em] text-[#141826]">
                No paper. No queue.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#454B57]">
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
