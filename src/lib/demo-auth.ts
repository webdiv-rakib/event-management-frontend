import type { User } from "@/types";

export type DemoRole = "ORGANIZER" | "ADMIN" | "ATTENDEE";

const DEMO_SESSION_KEY = "eventsphere_demo_user";

/**
 * Controlled strictly by NEXT_PUBLIC_ENABLE_DEMO_AUTH="true".
 * Off by default; remove or set to "false" once the real backend is live.
 */
export function isDemoAuthEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";
}

export const DEMO_USERS: Record<DemoRole, User> = {
  ORGANIZER: {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Rakib (Demo Organizer)",
    email: "organizer.demo@eventsphere.local",
    role: "ORGANIZER",
    status: "ACTIVE",
    authProvider: "CREDENTIAL",
    emailVerified: true,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
  ADMIN: {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Admin (Demo)",
    email: "admin.demo@eventsphere.local",
    role: "ADMIN",
    status: "ACTIVE",
    authProvider: "CREDENTIAL",
    emailVerified: true,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
  ATTENDEE: {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Attendee (Demo)",
    email: "attendee.demo@eventsphere.local",
    role: "ATTENDEE",
    status: "ACTIVE",
    authProvider: "CREDENTIAL",
    emailVerified: true,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
};

export function getDemoUser(): User | null {
  if (!isDemoAuthEnabled() || typeof window === "undefined") {
    return null;
  }

  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setDemoUser(role: DemoRole): User | null {
  if (!isDemoAuthEnabled() || typeof window === "undefined") {
    return null;
  }

  const demoUser = DEMO_USERS[role];
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  return demoUser;
}

export function clearDemoUser(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}
