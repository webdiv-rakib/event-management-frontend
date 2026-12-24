"use client";

import { useMemo, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import {
  useAdminOrganizers,
  useUpdateOrganizerStatusMutation,
} from "@/hooks/useAdmin";
import { cn } from "@/lib/format";
import { formatDate } from "@/lib/format";
import type {
  OrganizerApplication,
  OrganizerApplicationStatus,
  OrganizerStatusFilter,
} from "@/types/admin";

const FILTERS: Array<{ value: OrganizerStatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "BLOCKED", label: "Blocked" },
];

function applicantName(app: OrganizerApplication): string {
  return app.name ?? app.user?.name ?? "Unknown applicant";
}

function applicantEmail(app: OrganizerApplication): string {
  return app.email ?? app.user?.email ?? "—";
}

function organizationName(app: OrganizerApplication): string {
  return (
    app.organizationName ??
    app.organizerProfile?.organizationName ??
    "—"
  );
}

function statusBadge(status: OrganizerApplicationStatus) {
  switch (status) {
    case "APPROVED":
      return <Badge variant="success">APPROVED</Badge>;
    case "PENDING":
      return <Badge variant="warning">PENDING</Badge>;
    case "REJECTED":
      return <Badge variant="danger">REJECTED</Badge>;
    case "BLOCKED":
      return <Badge variant="danger">BLOCKED</Badge>;
  }
}

export function OrganizerApprovalsClient() {
  const [filter, setFilter] = useState<OrganizerStatusFilter>("PENDING");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = useAdminOrganizers(filter);
  const updateStatus = useUpdateOrganizerStatusMutation();

  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  const act = (id: string, status: OrganizerApplicationStatus, name: string) => {
    updateStatus.mutate(
      { id, status },
      {
        onSuccess: () => toast.success(`${name} marked ${status}`),
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Action failed",
          ),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
          <ShieldCheck className="h-6 w-6 text-(--es-primary)" />
          Organizer approvals
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Review applications, then approve, reject, or block organizers.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            onClick={() => {
              setFilter(option.value);
              setSelectedId(null);
            }}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-semibold transition",
              filter === option.value
                ? "bg-(--es-ink) text-(--es-surface)"
                : "border border-(--es-border-control) bg-(--es-surface) text-(--es-ink) hover:bg-(--es-surface-subtle)",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <PageLoader label="Loading applications…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load applications"
          message={
            query.error instanceof Error ? query.error.message : "Please try again."
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.data?.endpointPending ? (
        <EmptyState
          title="Organizer approvals aren't available yet"
          description="The admin backend endpoint (BE-07) hasn't landed. This queue will populate automatically once it ships — no action needed here."
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${filter === "ALL" ? "" : filter.toLowerCase() + " "}applications`}
          description="Nothing to review in this filter right now."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="es-card divide-y divide-(--es-border-header) overflow-hidden">
            {items.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedId(app.id)}
                aria-pressed={selectedId === app.id}
                className={cn(
                  "flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition",
                  selectedId === app.id
                    ? "bg-(--es-rose-soft)/60"
                    : "hover:bg-(--es-surface-subtle)",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-(--es-ink)">
                    {organizationName(app)}
                  </span>
                  <span className="block text-xs text-(--es-muted)">
                    {applicantName(app)} · {applicantEmail(app)}
                    {app.createdAt ? ` · Applied ${formatDate(app.createdAt)}` : ""}
                  </span>
                </span>
                {statusBadge(app.status)}
              </button>
            ))}
          </div>

          <aside className="es-card h-fit p-5" aria-label="Application details">
            {selected ? (
              <>
                <h2 className="text-base font-semibold text-(--es-ink)">
                  {organizationName(selected)}
                </h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Applicant</dt>
                    <dd className="font-medium text-(--es-ink)">
                      {applicantName(selected)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Email</dt>
                    <dd className="font-medium text-(--es-ink)">
                      {applicantEmail(selected)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Applied</dt>
                    <dd className="font-medium text-(--es-ink)">
                      {formatDate(selected.createdAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Status</dt>
                    <dd>{statusBadge(selected.status)}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-2">
                  {selected.status !== "APPROVED" ? (
                    <button
                      type="button"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        act(selected.id, "APPROVED", organizationName(selected))
                      }
                      className="es-btn es-btn-primary es-btn-sm disabled:opacity-50"
                    >
                      {updateStatus.isPending &&
                      updateStatus.variables?.id === selected.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      Approve
                    </button>
                  ) : null}
                  {selected.status !== "REJECTED" ? (
                    <button
                      type="button"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        act(selected.id, "REJECTED", organizationName(selected))
                      }
                      className="inline-flex h-8 items-center rounded-lg border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-semibold text-(--es-danger-text) hover:bg-(--es-danger-bg) disabled:opacity-50"
                    >
                      Reject
                    </button>
                  ) : null}
                  {selected.status !== "BLOCKED" ? (
                    <button
                      type="button"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        act(selected.id, "BLOCKED", organizationName(selected))
                      }
                      className="inline-flex h-8 items-center rounded-lg border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-semibold text-(--es-ink) hover:bg-(--es-surface-subtle) disabled:opacity-50"
                    >
                      Block
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-(--es-muted)">
                Select an application to review its details and take action.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
