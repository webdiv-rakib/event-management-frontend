"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Loader2,
  Search,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import { useAuth } from "@/context/AuthContext";
import {
  useAdminStats,
  useAdminUsers,
  useUpdateUserStatusMutation,
} from "@/hooks/useAdmin";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Role, User } from "@/types";

const ROLE_OPTIONS: Array<{ value: Role | ""; label: string }> = [
  { value: "", label: "All roles" },
  { value: "ATTENDEE", label: "Attendee" },
  { value: "ORGANIZER", label: "Organizer" },
  { value: "EVENT_STAFF", label: "Event staff" },
  { value: "ADMIN", label: "Admin" },
  { value: "SUPER_ADMIN", label: "Super admin" },
];

function userStatusBadge(status: User["status"]) {
  if (status === "ACTIVE") return <Badge variant="success">ACTIVE</Badge>;
  if (status === "BLOCKED") return <Badge variant="danger">BLOCKED</Badge>;
  return <Badge variant="neutral">{status}</Badge>;
}

export function AdminDashboardClient() {
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");

  const statsQuery = useAdminStats();
  const usersQuery = useAdminUsers({ search, role: role || undefined, limit: 50 });
  const updateStatus = useUpdateUserStatusMutation();

  const users = usersQuery.data?.data ?? [];
  const stats = statsQuery.data;

  const handleToggleStatus = (target: User) => {
    const nextStatus = target.status === "ACTIVE" ? "BLOCKED" : "ACTIVE";
    updateStatus.mutate(
      { id: target.id, status: nextStatus },
      {
        onSuccess: () =>
          toast.success(`${target.name} marked ${nextStatus}`),
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Failed to update status",
          ),
      },
    );
  };

  const kpiCards = [
    { label: "Total users", icon: Users, value: stats?.totalUsers },
    {
      label: "Organizers",
      icon: ShieldCheck,
      value: stats?.totalOrganizers,
    },
    { label: "Events", icon: CalendarDays, value: stats?.totalEvents },
    { label: "Bookings", icon: Ticket, value: stats?.totalBookings },
    {
      label: "Platform revenue",
      icon: ClipboardList,
      value: stats ? formatCurrency(stats.platformRevenue, "BDT") : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-(--es-primary) uppercase">
          <ShieldCheck className="h-4 w-4" />
          Admin Console
        </span>
        <h1 className="mt-1 text-2xl font-semibold text-(--es-ink)">
          Platform overview
        </h1>
      </div>

      {stats?.endpointPending ? (
        <p className="rounded-[10px] bg-(--es-warning-bg) px-4 py-3 text-sm text-(--es-warning-text)">
          Platform stats aren’t available yet (BE-07 pending) — KPI cards show
          placeholders. User management below is fully live.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <div key={card.label} className="es-card p-5">
            <card.icon className="h-5 w-5 text-(--es-primary)" />
            <p className="mt-2 text-sm font-medium text-(--es-muted)">
              {card.label}
            </p>
            <p className="mt-1 text-2xl font-semibold text-(--es-ink)">
              {statsQuery.isLoading
                ? "…"
                : card.value === undefined
                  ? "—"
                  : card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/admin/organizers"
          className="es-card flex items-center justify-between p-5 transition hover:border-(--es-primary)"
        >
          <span>
            <span className="block font-semibold text-(--es-ink)">
              Organizer approvals
            </span>
            <span className="text-sm text-(--es-muted)">
              Review pending organizer applications
            </span>
          </span>
          {stats?.pendingOrganizers !== undefined ? (
            <Badge variant="warning">{stats.pendingOrganizers} pending</Badge>
          ) : null}
        </Link>
        <Link
          href="/admin/events"
          className="es-card flex items-center justify-between p-5 transition hover:border-(--es-primary)"
        >
          <span>
            <span className="block font-semibold text-(--es-ink)">
              Event moderation
            </span>
            <span className="text-sm text-(--es-muted)">
              Approve or reject submitted events
            </span>
          </span>
          {stats?.pendingEvents !== undefined ? (
            <Badge variant="warning">{stats.pendingEvents} pending</Badge>
          ) : null}
        </Link>
        <Link
          href="/admin/refunds"
          className="es-card flex items-center justify-between p-5 transition hover:border-(--es-primary)"
        >
          <span>
            <span className="block font-semibold text-(--es-ink)">
              Refund requests
            </span>
            <span className="text-sm text-(--es-muted)">
              Review and process attendee refund requests
            </span>
          </span>
        </Link>
      </div>

      <section aria-label="User management">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-(--es-ink)">
            <Users className="h-5 w-5 text-(--es-primary)" />
            User Management ({users.length})
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(searchInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-(--es-subtle)" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name or email..."
                aria-label="Search users"
                className="h-9 rounded-[10px] border border-(--es-border-input) bg-(--es-surface) pr-3 pl-9 text-xs text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary)"
              />
            </div>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role | "")}
              aria-label="Filter users by role"
              className="h-9 rounded-[10px] border border-(--es-border-input) bg-(--es-surface) px-3 text-xs font-medium text-(--es-ink) outline-none focus:border-(--es-primary)"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="es-btn es-btn-primary es-btn-sm h-9"
            >
              Search
            </button>
          </form>
        </div>

        <div className="es-card overflow-hidden">
          {usersQuery.isLoading ? (
            <PageLoader label="Loading users…" />
          ) : usersQuery.isError ? (
            <div className="p-4">
              <ErrorState
                title="Could not load users"
                message={
                  usersQuery.error instanceof Error
                    ? usersQuery.error.message
                    : "Please try again."
                }
                onRetry={() => void usersQuery.refetch()}
              />
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              title="No users found"
              description="Try a different search or role filter."
            />
          ) : (
            <div className="divide-y divide-(--es-border-header)">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const isUpdating =
                  updateStatus.isPending && updateStatus.variables?.id === u.id;
                return (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-(--es-ink)">
                        {u.name}
                      </p>
                      <p className="text-xs text-(--es-muted)">
                        {u.email} · Joined {formatDate(u.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">{u.role}</Badge>
                      {userStatusBadge(u.status)}
                      {!isSelf && u.role !== "SUPER_ADMIN" ? (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleToggleStatus(u)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-semibold text-(--es-ink) hover:bg-(--es-surface-subtle) disabled:opacity-50"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : null}
                          {u.status === "ACTIVE" ? "Block" : "Activate"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
