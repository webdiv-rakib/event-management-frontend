"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  description?: string;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  onClose: () => void;
  /** While true (e.g. submitting) Esc, backdrop and the close button do nothing. */
  busy?: boolean;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "w-[min(420px,calc(100vw-24px))]",
  md: "w-[min(560px,calc(100vw-24px))]",
  lg: "w-[min(720px,calc(100vw-24px))]",
};

/**
 * Modal on the native <dialog>: the page behind is inert (focus is trapped),
 * Esc closes it, and focus goes back to the control that opened it.
 * Mount it only while open so its form state resets each time.
 */
export function Modal({
  title,
  description,
  footer,
  size = "md",
  onClose,
  busy = false,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  // The control that opened the modal. Kept in a ref so React StrictMode's
  // double effect run in development cannot replace it with something inside the dialog.
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (openerRef.current === null) openerRef.current = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      const opener = openerRef.current;
      if (opener && opener !== document.body && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={() => {
        // Browsers may force-close on a repeated Esc even after cancel() was prevented.
        // Mid-request that would hide the result, so reopen and keep it modal.
        const dialog = ref.current;
        if (busy && dialog && !dialog.open) dialog.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
      className={`m-auto max-h-[92vh] ${SIZE_CLASSES[size]} overflow-y-auto rounded-[20px] border border-(--es-border) bg-(--es-surface) p-0 text-(--es-ink) backdrop:bg-black/40`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-(--es-border) px-5 py-4">
        <div className="min-w-0">
          <h2 id={titleId} className="text-[17px] font-bold">
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="mt-1 text-[13px] text-(--es-muted)">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="es-icon-btn shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="px-5 py-5">{children}</div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-(--es-border) bg-(--es-surface-subtle) px-5 py-3.5">
          {footer}
        </div>
      )}
    </dialog>
  );
}
