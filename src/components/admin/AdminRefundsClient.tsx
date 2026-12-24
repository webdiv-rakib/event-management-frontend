"use client";

import { useMemo, useState } from "react";
import { Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui/StateViews";
import {
  useAdminRefunds,
  useCheckRefundGatewayStatusMutation,
  useProcessRefundMutation,
  useReviewRefundMutation,
} from "@/hooks/useAdmin";
import { cn, formatCurrency, formatDateTime } from "@/lib/format";
import type {
  AdminRefundItem,
  AdminRefundStatus,
  AdminRefundStatusFilter,
} from "@/types/admin";

const FILTERS: Array<{ value: AdminRefundStatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "PROCESSING", label: "Processing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "FAILED", label: "Failed" },
];

function requesterName(item: AdminRefundItem): string {
  return item.requester?.name ?? item.user?.name ?? "Attendee";
}

function requesterEmail(item: AdminRefundItem): string {
  return item.requester?.email ?? item.user?.email ?? "—";
}

function refundAmount(item: AdminRefundItem): number {
  const num = Number(item.amount);
  return Number.isFinite(num) ? num : 0;
}

function refundStatusBadge(status: AdminRefundStatus) {
  switch (status) {
    case "COMPLETED":
      return <Badge variant="success">COMPLETED</Badge>;
    case "APPROVED":
      return <Badge variant="info">APPROVED</Badge>;
    case "REQUESTED":
      return <Badge variant="warning">REQUESTED</Badge>;
    case "PROCESSING":
      return <Badge variant="info">PROCESSING</Badge>;
    case "REJECTED":
      return <Badge variant="danger">REJECTED</Badge>;
    case "FAILED":
      return <Badge variant="danger">FAILED</Badge>;
  }
}

export function AdminRefundsClient() {
  const [filter, setFilter] = useState<AdminRefundStatusFilter>("REQUESTED");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState("");

  const query = useAdminRefunds(filter);
  const reviewMutation = useReviewRefundMutation();
  const processMutation = useProcessRefundMutation();
  const gatewayStatusMutation = useCheckRefundGatewayStatusMutation();

  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const rejectTarget = items.find((item) => item.id === rejectTargetId) ?? null;

  const isBusy =
    reviewMutation.isPending ||
    processMutation.isPending ||
    gatewayStatusMutation.isPending;

  const handleApprove = (item: AdminRefundItem) => {
    reviewMutation.mutate(
      { id: item.id, status: "APPROVED" },
      {
        onSuccess: () => toast.success("Refund request approved"),
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Failed to approve refund",
          ),
      },
    );
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    reviewMutation.mutate(
      {
        id: rejectTarget.id,
        status: "REJECTED",
        adminNote: adminNote || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Refund request rejected");
          setRejectTargetId(null);
          setAdminNote("");
        },
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Failed to reject refund",
          ),
      },
    );
  };

  const handleProcess = (item: AdminRefundItem) => {
    processMutation.mutate(item.id, {
      onSuccess: () => toast.success("Gateway refund initiated"),
      onError: (error) =>
        toast.error(
          error instanceof Error ? error.message : "Failed to process refund",
        ),
    });
  };

  const handleCheckGatewayStatus = (item: AdminRefundItem) => {
    gatewayStatusMutation.mutate(item.id, {
      onSuccess: (res) =>
        toast.success(
          res.data?.status
            ? `Gateway status: ${res.data.status}`
            : "Gateway status refreshed",
        ),
      onError: (error) =>
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to check gateway status",
        ),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-(--es-ink)">
          <RotateCcw className="h-6 w-6 text-(--es-primary)" />
          Refund requests
        </h1>
        <p className="mt-1 text-sm text-(--es-muted)">
          Review attendee refund requests, approve or reject them, and trigger
          gateway processing.
        </p>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter refund requests by status"
      >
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
        <PageLoader label="Loading refund requests…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load refund requests"
          message={
            query.error instanceof Error
              ? query.error.message
              : "Please try again."
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.data?.endpointPending ? (
        <EmptyState
          title="Refund management isn't available yet"
          description="The refund backend endpoints aren't deployed on the connected API yet. Requests will appear here automatically once they are live."
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${filter === "ALL" ? "" : filter.toLowerCase() + " "}refund requests`}
          description="Nothing to review in this filter right now."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <div className="es-card divide-y divide-(--es-border-header) overflow-hidden">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-pressed={selectedId === item.id}
                className={cn(
                  "flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition",
                  selectedId === item.id
                    ? "bg-(--es-rose-soft)/60"
                    : "hover:bg-(--es-surface-subtle)",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-(--es-ink)">
                    {item.booking?.event?.title ??
                      (item.booking?.bookingNumber
                        ? `Booking #${item.booking.bookingNumber}`
                        : `Refund ${item.id.slice(0, 8)}`)}
                  </span>
                  <span className="block text-xs text-(--es-muted)">
                    {requesterName(item)} ·{" "}
                    {formatCurrency(refundAmount(item), item.currency ?? "BDT")}
                    {item.createdAt ? ` · ${formatDateTime(item.createdAt)}` : ""}
                  </span>
                </span>
                {refundStatusBadge(item.status)}
              </button>
            ))}
          </div>

          <aside className="es-card h-fit p-5" aria-label="Refund details">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-(--es-ink)">
                    {selected.booking?.event?.title ?? "Refund request"}
                  </h2>
                  {refundStatusBadge(selected.status)}
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Requester</dt>
                    <dd className="text-right font-medium text-(--es-ink)">
                      {requesterName(selected)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Email</dt>
                    <dd className="truncate text-right font-medium text-(--es-ink)">
                      {requesterEmail(selected)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Amount</dt>
                    <dd className="font-semibold text-(--es-ink)">
                      {formatCurrency(
                        refundAmount(selected),
                        selected.currency ?? "BDT",
                      )}
                    </dd>
                  </div>
                  {selected.booking?.bookingNumber ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-(--es-muted)">Booking</dt>
                      <dd className="font-medium text-(--es-ink)">
                        #{selected.booking.bookingNumber}
                      </dd>
                    </div>
                  ) : null}
                  {selected.gatewayRefundId ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-(--es-muted)">Gateway Ref</dt>
                      <dd className="truncate font-mono text-xs text-(--es-ink)">
                        {selected.gatewayRefundId}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-3">
                    <dt className="text-(--es-muted)">Requested</dt>
                    <dd className="text-right font-medium text-(--es-ink)">
                      {formatDateTime(selected.createdAt)}
                    </dd>
                  </div>
                </dl>

                {selected.reason ? (
                  <div className="mt-4 rounded-[10px] border border-(--es-border-divider) bg-(--es-surface-subtle) p-3">
                    <p className="text-xs font-semibold text-(--es-muted)">
                      Reason
                    </p>
                    <p className="mt-1 text-sm text-(--es-ink) [overflow-wrap:anywhere]">
                      {selected.reason}
                    </p>
                  </div>
                ) : null}

                {selected.adminNote ? (
                  <div className="mt-3 rounded-[10px] border border-(--es-border-divider) bg-(--es-surface-subtle) p-3">
                    <p className="text-xs font-semibold text-(--es-muted)">
                      Admin note
                    </p>
                    <p className="mt-1 text-sm text-(--es-ink) [overflow-wrap:anywhere]">
                      {selected.adminNote}
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  {selected.status === "REQUESTED" ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(selected)}
                        className="es-btn es-btn-primary es-btn-sm disabled:opacity-50"
                      >
                        {reviewMutation.isPending &&
                        reviewMutation.variables?.id === selected.id &&
                        reviewMutation.variables?.status === "APPROVED" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setRejectTargetId(selected.id)}
                        className="inline-flex h-9 items-center rounded-lg border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-semibold text-(--es-danger-text) hover:bg-(--es-danger-bg) disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}

                  {selected.status === "APPROVED" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleProcess(selected)}
                      className="es-btn es-btn-primary es-btn-sm disabled:opacity-50"
                    >
                      {processMutation.isPending &&
                      processMutation.variables === selected.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      Process refund
                    </button>
                  ) : null}

                  {selected.status === "PROCESSING" ||
                  selected.status === "COMPLETED" ||
                  selected.status === "FAILED" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCheckGatewayStatus(selected)}
                      className="es-btn es-btn-sm disabled:opacity-50"
                    >
                      {gatewayStatusMutation.isPending &&
                      gatewayStatusMutation.variables === selected.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Check gateway status
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-(--es-muted)">
                Select a refund request to review its details and take action.
              </p>
            )}
          </aside>
        </div>
      )}

      {rejectTarget ? (
        <Modal
          title="Reject refund request"
          onClose={() => setRejectTargetId(null)}
          busy={reviewMutation.isPending}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-(--es-ink)">
                Admin note <span className="text-(--es-muted)">(optional)</span>
              </span>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows={4}
                placeholder="Explain why this refund request was rejected…"
                className="w-full rounded-[10px] border border-(--es-border-input) bg-(--es-surface) px-3 py-2 text-sm text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary)"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => setRejectTargetId(null)}
                className="es-btn es-btn-sm disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={handleConfirmReject}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-(--es-primary) px-4 text-sm font-semibold text-white hover:bg-(--es-primary-hover) disabled:opacity-50"
              >
                {reviewMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Reject refund
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
