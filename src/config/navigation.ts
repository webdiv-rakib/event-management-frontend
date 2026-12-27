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
  SUPER_ADMIN_DASHBOARD: "/admin",
  SCANNER: "/scanner",
} as const;

export const PUBLIC_NAV_LINKS: { label: string; href: string }[] = [
  { label: "Explore", href: ROUTES.EVENTS },
  { label: "Categories", href: `${ROUTES.EVENTS}#categories` },
  { label: "For organizers", href: ROUTES.ORGANIZER_DASHBOARD },
  { label: "My tickets", href: ROUTES.MY_TICKETS },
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
      { label: "Apply", href: `${ROUTES.REGISTER}?role=organizer` },
      { label: "Dashboard", href: ROUTES.ORGANIZER_DASHBOARD },
      { label: "Check-in app", href: ROUTES.SCANNER },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "My tickets", href: ROUTES.MY_TICKETS },
      { label: "Profile & settings", href: ROUTES.DASHBOARD },
      { label: "Sign in", href: ROUTES.LOGIN },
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
      { label: "Bookings", href: "/organizer/bookings", icon: "shopping-bag" },
      { label: "Promo codes", href: "/organizer/promos", icon: "tag" },
      { label: "Check-in", href: "/organizer/check-in", icon: "qr-code" },
      { label: "Attendees", href: "/organizer/attendees", icon: "users" },
      { label: "Analytics", href: ROUTES.ORGANIZER_ANALYTICS, icon: "bar-chart" },
      { label: "AI assistant", href: "/organizer/ai-assistant", icon: "sparkles" },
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
      { label: "Profile & settings", href: ROUTES.DASHBOARD, icon: "settings" },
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
      { label: "Organizer approval", href: "/admin/organizers", icon: "shield-check" },
      { label: "Event moderation", href: "/admin/events", icon: "calendar" },
      { label: "Refund requests", href: "/admin/refunds", icon: "rotate-ccw" },
    ],
    widget: {
      title: "Your permissions",
      description: "Users, organizers, events, and refund actions are logged.",
      tone: "default",
    },
  },
  "super-admin": {
    sectionLabel: "Super Admin",
    homeLabel: "Super Admin",
    homeHref: ROUTES.ADMIN_DASHBOARD,
    navItems: [
      { label: "Dashboard", href: ROUTES.ADMIN_DASHBOARD, icon: "dashboard" },
      { label: "Organizer approval", href: "/admin/organizers", icon: "shield-check" },
      { label: "Event moderation", href: "/admin/events", icon: "calendar" },
      { label: "Refund requests", href: "/admin/refunds", icon: "rotate-ccw" },
      { label: "Organizer workspace", href: ROUTES.ORGANIZER_DASHBOARD, icon: "clipboard-list" },
    ],
    widget: {
      title: "Super Admin",
      description: "Elevated controls enabled · All actions are recorded in the audit log.",
      tone: "rose",
    },
  },
};
