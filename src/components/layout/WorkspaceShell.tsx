"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  ClipboardList,
  Compass,
  Flag,
  Home,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusSquare,
  QrCode,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Tag,
  Ticket,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import {
  WORKSPACE_CONFIGS,
  type NavIconKey,
  type WorkspaceVariant,
} from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/format";

function renderNavIcon(icon: NavIconKey) {
  const iconClass = "h-[18px] w-[18px] shrink-0";
  switch (icon) {
    case "dashboard":
      return <LayoutDashboard className={iconClass} />;
    case "calendar":
      return <Calendar className={iconClass} />;
    case "plus-square":
      return <PlusSquare className={iconClass} />;
    case "ticket":
      return <Ticket className={iconClass} />;
    case "shopping-bag":
      return <ShoppingBag className={iconClass} />;
    case "tag":
      return <Tag className={iconClass} />;
    case "qr-code":
      return <QrCode className={iconClass} />;
    case "users":
      return <Users className={iconClass} />;
    case "user-plus":
      return <UserPlus className={iconClass} />;
    case "bar-chart":
      return <BarChart3 className={iconClass} />;
    case "sparkles":
      return <Sparkles className={iconClass} />;
    case "settings":
      return <Settings className={iconClass} />;
    case "home":
      return <Home className={iconClass} />;
    case "compass":
      return <Compass className={iconClass} />;
    case "star":
      return <Star className={iconClass} />;
    case "shield-check":
      return <ShieldCheck className={iconClass} />;
    case "layers":
      return <Layers className={iconClass} />;
    case "flag":
      return <Flag className={iconClass} />;
    case "rotate-ccw":
      return <RotateCcw className={iconClass} />;
    case "life-buoy":
      return <LifeBuoy className={iconClass} />;
    case "wallet":
      return <Wallet className={iconClass} />;
    case "sliders":
      return <Sliders className={iconClass} />;
    case "lock":
      return <Lock className={iconClass} />;
    case "activity":
      return <Activity className={iconClass} />;
    case "clipboard-list":
      return <ClipboardList className={iconClass} />;
  }
}

function getBreadcrumbLabel(pathname: string, rootLabel: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return "Dashboard";
  const last = segments[segments.length - 1];
  if (last === "new") return "Create event";
  return last
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || rootLabel;
}

interface WorkspaceShellProps {
  variant: WorkspaceVariant;
  children: React.ReactNode;
}

export function WorkspaceShell({ variant, children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const config = WORKSPACE_CONFIGS[variant];
  const currentLabel = getBreadcrumbLabel(pathname, config.homeLabel);

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "ES";

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === config.homeHref) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <div
          className={cn(
            "flex items-center px-2 py-1",
            collapsed && !isMobile ? "justify-center" : "justify-between"
          )}
        >
          <Logo
            href="/"
            size="sm"
            showWordmark={!collapsed || isMobile}
          />
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="es-icon-btn"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                className="es-icon-btn"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {collapsed && !isMobile && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="es-icon-btn"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {(!collapsed || isMobile) && (
          <p className="mt-5 mb-2 px-3 text-xs font-medium text-[#5C6370]">
            {config.sectionLabel}
          </p>
        )}

        <nav className={cn("space-y-1", collapsed && !isMobile && "mt-4")}>
          {config.navItems.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={`${item.label}-${item.href}`}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={cn(
                  "relative flex h-[44px] items-center rounded-[10px] px-3 text-sm transition",
                  collapsed && !isMobile ? "justify-center" : "gap-3",
                  active
                    ? "bg-white font-semibold text-[#141826] shadow-[0_1px_3px_rgba(16,24,40,0.08)]"
                    : "font-medium text-[#2A2F3A] hover:bg-white/70 hover:text-[#141826]"
                )}
              >
                <span className={active ? "text-[#E8194F]" : "text-[#5C6370]"}>
                  {renderNavIcon(item.icon)}
                </span>
                {(!collapsed || isMobile) && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FDE6EB] px-1.5 text-[11px] font-semibold text-[#A80E36]">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
                {active && (
                  <span className="absolute right-0 h-[22px] w-[3px] rounded-l-full bg-[#E8194F]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {(!collapsed || isMobile) && (
        <div
          className={cn(
            "es-card p-4",
            config.widget.tone === "rose" && "border-[#F3B4C4] bg-[#FDE7EC]/50"
          )}
        >
          <p className="text-xs font-semibold text-[#141826]">
            {config.widget.title}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5C6370]">
            {config.widget.description}
          </p>
          {config.widget.href && config.widget.ctaLabel && (
            <Link
              href={config.widget.href}
              onClick={() => setMobileOpen(false)}
              className="mt-2.5 inline-block text-xs font-semibold text-[#D61F4E] hover:text-[#A8143A]"
            >
              {config.widget.ctaLabel} &rarr;
            </Link>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F4F6] p-2.5 sm:p-3.5">
      <div className="flex items-start gap-3.5">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "sticky top-3.5 hidden shrink-0 self-start py-2 transition-all duration-200 lg:block",
            collapsed ? "w-[72px]" : "w-[244px] px-1"
          )}
        >
          {sidebarContent(false)}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close overlay"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#141826]/40"
            />
            <aside className="relative z-10 h-full w-[264px] overflow-y-auto bg-[#F3F4F6] p-3.5 shadow-xl">
              {sidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Main Workspace Panel */}
        <main className="min-h-[calc(100vh-28px)] min-w-0 flex-1 rounded-[20px] border border-[#E6E8EC] bg-white px-4 py-5 sm:px-7 sm:py-6 lg:px-9 lg:pb-9">
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#F0F1F3] pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="es-icon-btn lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <Link
                  href={config.homeHref}
                  className="font-medium text-[#5C6370] transition hover:text-[#141826]"
                >
                  {config.homeLabel}
                </Link>
                <span className="text-[#8A909B]">/</span>
                <span className="font-semibold text-[#141826]">
                  {currentLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Notifications"
                className="es-icon-btn relative"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-2 h-[7px] w-[7px] rounded-full bg-[#E8194F]" />
              </button>

              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8EFFE] text-xs font-bold text-[#2952CC]">
                  {userInitials}
                </span>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-[#141826]">
                    {user?.name || "Guest User"}
                  </p>
                  <p className="text-[11px] leading-tight text-[#5C6370]">
                    {user?.role || config.sectionLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
