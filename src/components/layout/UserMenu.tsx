"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  CalendarPlus,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  QrCode,
  Shield,
  Ticket,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/format";
import type { Role } from "@/types";

interface MenuLink {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export function getRoleMenuLinks(role: Role): MenuLink[] {
  const iconClass = "h-4 w-4 shrink-0 text-(--es-muted)";

  switch (role) {
    case "ADMIN":
    case "SUPER_ADMIN":
      return [
        {
          label: "Admin console",
          href: ROUTES.ADMIN_DASHBOARD,
          icon: <Shield className={iconClass} />,
        },
        {
          label: "Organizer workspace",
          href: ROUTES.ORGANIZER_DASHBOARD,
          icon: <LayoutDashboard className={iconClass} />,
        },
        {
          label: "Profile & settings",
          href: ROUTES.DASHBOARD,
          icon: <UserIcon className={iconClass} />,
        },
      ];
    case "ORGANIZER":
      return [
        {
          label: "Organizer dashboard",
          href: ROUTES.ORGANIZER_DASHBOARD,
          icon: <LayoutDashboard className={iconClass} />,
        },
        {
          label: "Create event",
          href: ROUTES.ORGANIZER_CREATE_EVENT,
          icon: <CalendarPlus className={iconClass} />,
        },
        {
          label: "Analytics",
          href: ROUTES.ORGANIZER_ANALYTICS,
          icon: <BarChart3 className={iconClass} />,
        },
        {
          label: "My tickets",
          href: ROUTES.MY_TICKETS,
          icon: <Ticket className={iconClass} />,
        },
        {
          label: "Profile & settings",
          href: ROUTES.DASHBOARD,
          icon: <UserIcon className={iconClass} />,
        },
      ];
    case "EVENT_STAFF":
      return [
        {
          label: "QR Check-in Scanner",
          href: ROUTES.SCANNER,
          icon: <QrCode className={iconClass} />,
        },
        {
          label: "Profile & settings",
          href: ROUTES.DASHBOARD,
          icon: <UserIcon className={iconClass} />,
        },
      ];
    default:
      return [
        {
          label: "My tickets",
          href: ROUTES.MY_TICKETS,
          icon: <Ticket className={iconClass} />,
        },
        {
          label: "Profile & orders",
          href: ROUTES.DASHBOARD,
          icon: <UserIcon className={iconClass} />,
        },
        {
          label: "Explore events",
          href: ROUTES.EVENTS,
          icon: <Compass className={iconClass} />,
        },
      ];
  }
}

export function getRoleDisplay(role: Role): {
  label: string;
  avatarClass: string;
  badgeVariant: BadgeVariant;
} {
  switch (role) {
    case "SUPER_ADMIN":
      return {
        label: "Super Admin",
        avatarClass: "bg-(--es-danger-bg) text-(--es-danger-text)",
        badgeVariant: "danger",
      };
    case "ADMIN":
      return {
        label: "Admin",
        avatarClass: "bg-(--es-purple-soft) text-(--es-purple)",
        badgeVariant: "info",
      };
    case "ORGANIZER":
      return {
        label: "Organizer",
        avatarClass: "bg-(--es-blue-soft) text-(--es-blue)",
        badgeVariant: "info",
      };
    case "EVENT_STAFF":
      return {
        label: "Event Staff",
        avatarClass: "bg-(--es-amber-soft) text-(--es-amber)",
        badgeVariant: "warning",
      };
    default:
      return {
        label: "Attendee",
        avatarClass: "bg-(--es-success-bg) text-(--es-success-text)",
        badgeVariant: "success",
      };
  }
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ES"
  );
}

interface UserMenuProps {
  compact?: boolean;
}

export function UserMenu({ compact = false }: UserMenuProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const roleInfo = getRoleDisplay(user.role);
  const links = getRoleMenuLinks(user.role);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setOpen(false);
      toast.success("Signed out");
      router.push(ROUTES.LOGIN);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2.5 rounded-full border border-(--es-border-control) bg-(--es-surface) py-1 pr-3 pl-1 transition hover:border-(--es-subtle) hover:bg-(--es-surface-subtle)",
          open && "border-(--es-primary)/40 bg-(--es-surface-subtle)"
        )}
      >
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
            roleInfo.avatarClass
          )}
        >
          {getInitials(user.name)}
        </span>

        {!compact && (
          <span className="hidden text-left sm:block">
            <span className="block max-w-[130px] truncate text-xs font-semibold leading-tight text-(--es-ink)">
              {user.name}
            </span>
            <span className="block text-[11px] leading-tight text-(--es-muted)">
              {roleInfo.label}
            </span>
          </span>
        )}

        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-(--es-muted) transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[260px] rounded-[14px] border border-(--es-border) bg-(--es-surface) p-2 shadow-[0_12px_32px_rgba(16,24,40,0.18)]"
        >
          <div className="border-b border-(--es-border-divider) px-3 pt-2 pb-3">
            <p className="truncate text-sm font-semibold text-(--es-ink)">
              {user.name}
            </p>
            <p className="truncate text-xs text-(--es-muted)">{user.email}</p>
            <div className="mt-2">
              <Badge variant={roleInfo.badgeVariant}>{roleInfo.label}</Badge>
            </div>
          </div>

          <div className="py-1.5">
            {links.map((item) => (
              <Link
                key={`${item.label}-${item.href}`}
                href={item.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium text-(--es-nav-text) transition hover:bg-(--es-canvas) hover:text-(--es-ink)"
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="border-t border-(--es-border-divider) pt-1.5">
            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-semibold text-(--es-danger-text) transition hover:bg-(--es-danger-bg) disabled:opacity-50"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>{loggingOut ? "Signing out..." : "Log out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
