import Link from "next/link";
import { ROUTES } from "@/config/navigation";
import { cn } from "@/lib/format";

interface AuthTabsProps {
  active: "login" | "register";
}

export function AuthTabs({ active }: AuthTabsProps) {
  return (
    <div className="grid grid-cols-2 rounded-[12px] bg-(--es-pill-bg) p-1">
      <Link
        href={ROUTES.LOGIN}
        className={cn(
          "flex h-9 items-center justify-center rounded-[9px] text-sm transition",
          active === "login"
            ? "bg-(--es-surface) font-semibold text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            : "font-medium text-(--es-muted) hover:text-(--es-ink)"
        )}
      >
        Sign in
      </Link>
      <Link
        href={ROUTES.REGISTER}
        className={cn(
          "flex h-9 items-center justify-center rounded-[9px] text-sm transition",
          active === "register"
            ? "bg-(--es-surface) font-semibold text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            : "font-medium text-(--es-muted) hover:text-(--es-ink)"
        )}
      >
        Create account
      </Link>
    </div>
  );
}
