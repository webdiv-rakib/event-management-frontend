import Link from "next/link";
import { ROUTES } from "@/config/navigation";
import { cn } from "@/lib/format";

interface AuthTabsProps {
  active: "login" | "register";
}

export function AuthTabs({ active }: AuthTabsProps) {
  const baseClass =
    "flex h-9 items-center justify-center rounded-[9px] text-sm transition";
  const activeClass =
    "bg-(--es-surface) font-semibold text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]";
  const inactiveClass =
    "font-medium text-(--es-muted) hover:text-(--es-ink)";

  return (
    <div className="grid grid-cols-2 rounded-[12px] bg-(--es-pill-bg) p-1">
      {active === "login" ? (
        <span aria-current="page" className={cn(baseClass, activeClass)}>
          Sign in
        </span>
      ) : (
        <Link
          href={ROUTES.LOGIN}
          prefetch
          className={cn(baseClass, inactiveClass)}
        >
          Sign in
        </Link>
      )}
      {active === "register" ? (
        <span aria-current="page" className={cn(baseClass, activeClass)}>
          Create account
        </span>
      ) : (
        <Link
          href={ROUTES.REGISTER}
          prefetch
          className={cn(baseClass, inactiveClass)}
        >
          Create account
        </Link>
      )}
    </div>
  );
}
