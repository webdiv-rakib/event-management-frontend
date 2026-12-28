"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

const BARE_ROUTE_PREFIXES = [
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/organizer",
  "/dashboard",
  "/my-tickets",
  "/admin",
  "/super-admin",
  "/scanner",
];

function isBareRoute(pathname: string): boolean {
  return BARE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function shouldHideFooter(pathname: string): boolean {
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return true;
  }
  // Hide footer on event detail pages (/events/[id]), keep on /events listing
  if (pathname.startsWith("/events/")) {
    return true;
  }
  return false;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";

  if (isBareRoute(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-(--es-bg-public)">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!shouldHideFooter(pathname) && <Footer />}
    </div>
  );
}
