"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogOut, Menu, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import {
  getRoleDisplay,
  getRoleMenuLinks,
  UserMenu,
} from "@/components/layout/UserMenu";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PUBLIC_NAV_LINKS, ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setMobileOpen(false);
    if (trimmed) {
      router.push(`${ROUTES.EVENTS}?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(ROUTES.EVENTS);
    }
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.success("Signed out");
    router.push(ROUTES.LOGIN);
  };

  const isLinkActive = (href: string) => {
    const cleanHref = href.split("#")[0];
    if (!cleanHref || cleanHref === "/") {
      return pathname === "/";
    }
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  const mobileRoleLinks = user ? getRoleMenuLinks(user.role) : [];
  const mobileRoleInfo = user ? getRoleDisplay(user.role) : null;

  const canSeeOrganizerNav =
    !isAuthenticated ||
    !user ||
    user.role === "ORGANIZER" ||
    user.role === "ADMIN" ||
    user.role === "SUPER_ADMIN";

  const visibleNavLinks = PUBLIC_NAV_LINKS.filter(
    (item) => item.href !== ROUTES.ORGANIZER_DASHBOARD || canSeeOrganizerNav
  );

  return (
    <header className="sticky top-0 z-40 border-b border-(--es-border-header) bg-(--es-surface)">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:gap-8 lg:px-10">
        <Logo href={ROUTES.HOME} />

        <nav className="hidden items-center gap-6 lg:flex">
          {visibleNavLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`text-sm font-medium transition ${
                isLinkActive(item.href)
                  ? "font-semibold text-(--es-ink)"
                  : "text-(--es-secondary) hover:text-(--es-ink)"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 lg:flex">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-(--es-subtle)" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events"
              className="h-10 w-[220px] rounded-[10px] border border-(--es-border-control) bg-(--es-surface) pr-3 pl-9 text-sm text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary) lg:w-[200px] xl:w-[260px]"
            />
          </form>

          <ThemeToggle />

          {isAuthenticated && user ? (
            <UserMenu />
          ) : (
            <>
              <Link href={ROUTES.MY_TICKETS} className="es-btn es-btn-sm">
                My tickets
              </Link>
              <Link
                href={ROUTES.LOGIN}
                className="es-btn es-btn-primary es-btn-sm"
              >
                Sign in
              </Link>
            </>
          )}
        </div>

        <ThemeToggle className="es-icon-btn ml-auto lg:hidden" />

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="es-icon-btn lg:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-(--es-border-header) bg-(--es-surface) px-4 py-4 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-(--es-subtle)" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events"
              className="h-10 w-full rounded-[10px] border border-(--es-border-control) bg-(--es-surface) pr-3 pl-9 text-sm text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary)"
            />
          </form>

          <div className="flex flex-col gap-1">
            {visibleNavLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-[10px] px-3 py-2.5 text-sm font-medium ${
                  isLinkActive(item.href)
                    ? "bg-(--es-pill-bg) font-semibold text-(--es-ink)"
                    : "text-(--es-secondary) hover:bg-(--es-surface-subtle)"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-(--es-border-divider) pt-3">
            {isAuthenticated && user && mobileRoleInfo ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-[12px] bg-(--es-surface-subtle) px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-(--es-ink)">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-(--es-muted)">
                      {user.email}
                    </p>
                  </div>
                  <Badge variant={mobileRoleInfo.badgeVariant}>
                    {mobileRoleInfo.label}
                  </Badge>
                </div>

                <div className="flex flex-col gap-1">
                  {mobileRoleLinks.map((item) => (
                    <Link
                      key={`${item.label}-${item.href}`}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium text-(--es-nav-text) hover:bg-(--es-canvas)"
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="es-btn es-btn-sm w-full border-(--es-rose-border) text-(--es-danger-text) hover:bg-(--es-danger-bg)"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={ROUTES.MY_TICKETS}
                  onClick={() => setMobileOpen(false)}
                  className="es-btn es-btn-sm w-full"
                >
                  My tickets
                </Link>
                <Link
                  href={ROUTES.LOGIN}
                  onClick={() => setMobileOpen(false)}
                  className="es-btn es-btn-primary es-btn-sm w-full"
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
