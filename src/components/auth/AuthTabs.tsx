import Link from "next/link";
import { ROUTES } from "@/config/navigation";
import { cn } from "@/lib/format";

interface AuthTabsProps {
  active: "login" | "register";
}

export function AuthTabs({ active }: AuthTabsProps) {
  return (
    <div className="grid grid-cols-2 rounded-[12px] bg-[#F1F2F4] p-1">
      <Link
        href={ROUTES.LOGIN}
        className={cn(
          "flex h-9 items-center justify-center rounded-[9px] text-sm transition",
          active === "login"
            ? "bg-white font-semibold text-[#141826] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            : "font-medium text-[#5C6370] hover:text-[#141826]"
        )}
      >
        Sign in
      </Link>
      <Link
        href={ROUTES.REGISTER}
        className={cn(
          "flex h-9 items-center justify-center rounded-[9px] text-sm transition",
          active === "register"
            ? "bg-white font-semibold text-[#141826] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            : "font-medium text-[#5C6370] hover:text-[#141826]"
        )}
      >
        Create account
      </Link>
    </div>
  );
}
