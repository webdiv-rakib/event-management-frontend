import Link from "next/link";
import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";

export function PageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-4 py-12">
      <Loader2 className="h-7 w-7 animate-spin text-[#E8194F]" />
      <p className="text-sm font-medium text-[#5C6370]">{label}</p>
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
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="es-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F2F4] text-[#5C6370]">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[#141826]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[#5C6370]">{description}</p>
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
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDE6EB] text-[#A80E36]">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[#141826]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5C6370]">{message}</p>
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
