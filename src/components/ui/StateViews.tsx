import Link from "next/link";
import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/format";

export function PageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-4 py-12">
      <Loader2 className="h-7 w-7 animate-spin text-(--es-primary)" />
      <p className="text-sm font-medium text-(--es-muted)">{label}</p>
    </div>
  );
}

interface CardSkeletonProps {
  lines?: number;
  className?: string;
}

export function CardSkeleton({ lines = 3, className }: CardSkeletonProps) {
  return (
    <div
      className={cn("es-card animate-pulse p-5", className)}
      aria-hidden="true"
    >
      <div className="h-4 w-1/3 rounded bg-(--es-track)" />
      <div className="mt-3 h-7 w-1/2 rounded bg-(--es-track)" />
      {lines > 1 && (
        <div className="mt-4 space-y-2">
          {Array.from({ length: lines - 1 }, (_, index) => (
            <div
              key={index}
              className={cn(
                "h-3.5 rounded bg-(--es-track)",
                index === lines - 2 ? "w-2/3" : "w-full"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
  className,
}: TableSkeletonProps) {
  return (
    <div
      className={cn("es-card animate-pulse overflow-hidden", className)}
      aria-hidden="true"
    >
      <div className="border-b border-(--es-border) bg-(--es-surface-subtle) px-5 py-3.5">
        <div className="flex gap-4">
          {Array.from({ length: columns }, (_, index) => (
            <div
              key={index}
              className={cn(
                "h-3.5 rounded bg-(--es-track)",
                index === 0 ? "flex-[1.6]" : "flex-1"
              )}
            />
          ))}
        </div>
      </div>
      <div className="divide-y divide-(--es-border-divider)">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-4 px-5 py-4">
            {Array.from({ length: columns }, (_, colIndex) => (
              <div
                key={colIndex}
                className={cn(
                  "h-4 rounded bg-(--es-track)",
                  colIndex === 0 ? "flex-[1.6]" : "flex-1"
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        compact
          ? "flex flex-col items-center justify-center px-4 py-8 text-center"
          : "es-card flex flex-col items-center justify-center px-6 py-12 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--es-pill-bg) text-(--es-muted)">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-(--es-ink)">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-(--es-muted)">{description}</p>
      )}
      {actionLabel && actionHref && (
        <Link href={actionHref} className="es-btn es-btn-primary es-btn-sm mt-5">
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="es-btn es-btn-primary es-btn-sm mt-5"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message = "We could not load this content. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="es-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--es-danger-bg) text-(--es-danger-text)">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-(--es-ink)">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-(--es-muted)">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="es-btn es-btn-sm mt-5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}
