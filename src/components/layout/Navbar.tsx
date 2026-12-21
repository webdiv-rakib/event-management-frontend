"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogOut, Menu, Search, User as UserIcon, X } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { PUBLIC_NAV_LINKS, ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const workspaceHref = isAdmin ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD;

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
    router.push(ROUTES.LOGIN);
  };

  const isLinkActive = (href: string) => {
    const cleanHref = href.split("#")[0];
    if (!cleanHref || cleanHref === "/") {
      return pathname === "/";
    }
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#ECEEF1] bg-white">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:gap-8 lg:px-10">
        <Logo href={ROUTES.HOME} />

        <nav className="hidden items-center gap-6 md:flex">
          {PUBLIC_NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`text-sm font-medium transition ${
                isLinkActive(item.href)
                  ? "text-[#141826] font-semibold"
                  : "text-[#454B57] hover:text-[#141826]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A909B]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events"
              className="h-10 w-[220px] rounded-[10px] border border-[#E1E4E8] bg-white pr-3 pl-9 text-sm text-[#141826] outline-none placeholder:text-[#8A909B] focus:border-[#E8194F] lg:w-[260px]"
            />
          </form>

          {isAuthenticated && user ? (
            <>
              <Link
                href={workspaceHref}
                className="es-btn es-btn-sm"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#E8194F]" />
                <span className="max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="es-btn es-btn-sm hover:border-[#F3B4C4] hover:bg-[#FDE6EB] hover:text-[#A80E36]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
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

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="es-icon-btn ml-auto md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#ECEEF1] bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A909B]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events"
              className="h-10 w-full rounded-[10px] border border-[#E1E4E8] bg-white pr-3 pl-9 text-sm text-[#141826] outline-none placeholder:text-[#8A909B] focus:border-[#E8194F]"
            />
          </form>

          <div className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-[10px] px-3 py-2.5 text-sm font-medium ${
                  isLinkActive(item.href)
                    ? "bg-[#F1F2F4] font-semibold text-[#141826]"
                    : "text-[#454B57] hover:bg-[#F7F7F8]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-[#F0F1F3] pt-3">
            {isAuthenticated && user ? (
              <div className="flex flex-col gap-2">
                <Link
                  href={workspaceHref}
                  onClick={() => setMobileOpen(false)}
                  className="es-btn es-btn-sm w-full"
                >
                  <UserIcon className="h-3.5 w-3.5 text-[#E8194F]" />
                  {user.name}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="es-btn es-btn-sm w-full text-[#A80E36] hover:bg-[#FDE6EB]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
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
