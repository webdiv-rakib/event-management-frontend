export type WorkspaceVariant = "organizer" | "attendee" | "admin" | "super-admin";

export type NavIconKey =
  | "dashboard"
  | "calendar"
  | "plus-square"
  | "ticket"
  | "shopping-bag"
  | "tag"
  | "qr-code"
  | "users"
  | "user-plus"
  | "bar-chart"
  | "sparkles"
  | "settings"
  | "home"
  | "compass"
  | "star"
  | "shield-check"
  | "layers"
  | "flag"
  | "rotate-ccw"
  | "life-buoy"
  | "wallet"
  | "sliders"
  | "lock"
  | "activity"
  | "clipboard-list";

export interface NavItemConfig {
  label: string;
  href: string;
  icon: NavIconKey;
  badge?: string;
}

export interface FooterColumnConfig {
  title: string;
  links: { label: string; href: string }[];
}

export interface WorkspaceWidgetConfig {
  title: string;
  description: string;
  href?: string;
  ctaLabel?: string;
  tone?: "default" | "rose";
}

export interface WorkspaceConfig {
  sectionLabel: string;
  homeLabel: string;
  homeHref: string;
  navItems: NavItemConfig[];
  widget: WorkspaceWidgetConfig;
}

export const ROUTES = {
  HOME: "/",
  EVENTS: "/events",
  EVENT_DETAIL: (id: string) => `/events/${id}`,
  CHECKOUT: "/checkout",
  LOGIN: "/login",
  REGISTER: "/register",
  VERIFY_EMAIL: "/verify-email",
  FORGOT_PASSWORD: "/forgot-password",
  DASHBOARD: "/dashboard",
  MY_TICKETS: "/my-tickets",
  ORGANIZER_DASHBOARD: "/organizer",
  ORGANIZER_EVENTS: "/organizer/events",
  ORGANIZER_CREATE_EVENT: "/organizer/events/new",
  ORGANIZER_ANALYTICS: "/organizer/analytics",
  ADMIN_DASHBOARD: "/admin",
  SUPER_ADMIN_DASHBOARD: "/super-admin",
  SCANNER: "/scanner",
} as const;

export const PUBLIC_NAV_LINKS: { label: string; href: string }[] = [
  { label: "Explore", href: ROUTES.EVENTS },
  { label: "Categories", href: `${ROUTES.EVENTS}#categories` },
  { label: "For organizers", href: ROUTES.ORGANIZER_DASHBOARD },
  { label: "Help", href: "/#help" },
];

export const FOOTER_COLUMNS: FooterColumnConfig[] = [
  {
    title: "Explore",
    links: [
      { label: "All events", href: ROUTES.EVENTS },
      { label: "Categories", href: `${ROUTES.EVENTS}#categories` },
      { label: "This weekend", href: `${ROUTES.EVENTS}?date=weekend` },
    ],
  },
  {
    title: "Organizers",
    links: [
      { label: "Apply", href: ROUTES.REGISTER },
      { label: "Pricing", href: ROUTES.ORGANIZER_DASHBOARD },
      { label: "Check-in app", href: ROUTES.SCANNER },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help center", href: "/#help" },
      { label: "Refund policy", href: "/#refund-policy" },
      { label: "Contact", href: "/#contact" },
    ],
  },
];

export const WORKSPACE_CONFIGS: Record<WorkspaceVariant, WorkspaceConfig> = {
  organizer: {
    sectionLabel: "Organizer workspace",
    homeLabel: "Organizer",
    homeHref: ROUTES.ORGANIZER_DASHBOARD,
    navItems: [
      { label: "Dashboard", href: ROUTES.ORGANIZER_DASHBOARD, icon: "dashboard" },
      { label: "Events", href: ROUTES.ORGANIZER_EVENTS, icon: "calendar" },
      { label: "Create event", href: ROUTES.ORGANIZER_CREATE_EVENT, icon: "plus-square" },
      { label: "Tickets", href: "/organizer/tickets", icon: "ticket" },
      { label: "Bookings", href: "/organizer/bookings", icon: "shopping-bag" },
      { label: "Promo codes", href: "/organizer/promos", icon: "tag" },
      { label: "Check-in", href: "/organizer/check-in", icon: "qr-code" },
      { label: "Attendees", href: "/organizer/attendees", icon: "users" },
      { label: "Team", href: "/organizer/team", icon: "user-plus" },
      { label: "Analytics", href: ROUTES.ORGANIZER_ANALYTICS, icon: "bar-chart" },
      { label: "AI assistant", href: "/organizer/ai-assistant", icon: "sparkles" },
      { label: "Settings", href: "/organizer/settings", icon: "settings" },
    ],
    widget: {
      title: "AI event assistant",
      description: "Draft descriptions, suggest tier pricing, and summarize attendee feedback.",
      href: "/organizer/ai-assistant",
      ctaLabel: "Open assistant",
      tone: "default",
    },
  },
  attendee: {
    sectionLabel: "Attendee",
    homeLabel: "Home",
    homeHref: ROUTES.HOME,
    navItems: [
      { label: "Home", href: ROUTES.HOME, icon: "home" },
      { label: "Explore events", href: ROUTES.EVENTS, icon: "compass" },
      { label: "My tickets", href: ROUTES.MY_TICKETS, icon: "ticket" },
      { label: "Orders", href: ROUTES.DASHBOARD, icon: "shopping-bag" },
      { label: "Reviews", href: "/dashboard/reviews", icon: "star" },
      { label: "Settings", href: ROUTES.DASHBOARD, icon: "settings" },
    ],
    widget: {
      title: "Rate your last event",
      description: "Share feedback to help organizers improve upcoming editions.",
      href: ROUTES.MY_TICKETS,
      ctaLabel: "View past events",
      tone: "default",
    },
  },
  admin: {
    sectionLabel: "Admin console",
    homeLabel: "Admin",
    homeHref: ROUTES.ADMIN_DASHBOARD,
    navItems: [
      { label: "Dashboard", href: ROUTES.ADMIN_DASHBOARD, icon: "dashboard" },
      { label: "Organizer approval", href: "/admin/organizers", icon: "shield-check", badge: "7" },
      { label: "User management", href: ROUTES.ADMIN_DASHBOARD, icon: "users" },
      { label: "Event moderation", href: "/admin/events", icon: "calendar", badge: "4" },
      { label: "Categories", href: "/admin/categories", icon: "layers" },
      { label: "Reports", href: "/admin/reports", icon: "flag", badge: "3" },
      { label: "Refund requests", href: "/admin/refunds", icon: "rotate-ccw", badge: "5" },
      { label: "Support", href: "/admin/support", icon: "life-buoy" },
      { label: "Analytics", href: "/admin/analytics", icon: "bar-chart" },
    ],
    widget: {
      title: "Your permissions",
      description: "Users, organizers, events, refunds, and moderation actions are logged.",
      tone: "default",
    },
  },
  "super-admin": {
    sectionLabel: "Super Admin",
    homeLabel: "Super Admin",
    homeHref: ROUTES.SUPER_ADMIN_DASHBOARD,
    navItems: [
      { label: "Dashboard", href: ROUTES.SUPER_ADMIN_DASHBOARD, icon: "dashboard" },
      { label: "Admin management", href: "/super-admin/admins", icon: "shield-check" },
      { label: "Users", href: ROUTES.ADMIN_DASHBOARD, icon: "users" },
      { label: "Organizers", href: "/super-admin/organizers", icon: "clipboard-list" },
      { label: "Events", href: "/super-admin/events", icon: "calendar" },
      { label: "Financial overview", href: "/super-admin/finance", icon: "wallet" },
      { label: "Platform config", href: "/super-admin/config", icon: "sliders" },
      { label: "Security & audit", href: "/super-admin/audit", icon: "lock" },
      { label: "System monitoring", href: "/super-admin/monitoring", icon: "activity" },
    ],
    widget: {
      title: "Super Admin",
      description: "Elevated controls enabled · All actions are recorded in the audit log.",
      tone: "rose",
    },
  },
};
