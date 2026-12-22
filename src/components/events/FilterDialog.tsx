"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { EventFilterFields } from "@/components/events/EventFilterFields";
import type { EventFilters } from "@/lib/event-filters";

interface FilterDialogProps {
  open: boolean;
  onClose: () => void;
  filters: EventFilters;
  onChange: (patch: Partial<EventFilters>, options?: { replace?: boolean }) => void;
  onClear: () => void;
  resultLabel: string;
}

/** Mobile filter panel built on the native modal <dialog> (focus trap + Esc). */
export function FilterDialog({
  open,
  onClose,
  filters,
  onChange,
  onClear,
  resultLabel,
}: FilterDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="filter-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 mt-auto max-h-[90vh] w-full max-w-none overflow-y-auto rounded-t-[20px] bg-(--es-surface) p-0 backdrop:bg-black/40 md:hidden"
    >
      <div className="flex items-center justify-between border-b border-(--es-border) px-4 py-3">
        <h2 id="filter-dialog-title" className="text-[16px] font-semibold">
          Filters
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          className="es-icon-btn"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="px-4 py-5">
        <EventFilterFields
          idPrefix="dialog"
          filters={filters}
          onChange={onChange}
          layout="stacked"
        />
      </div>
      <div className="sticky bottom-0 flex gap-2 border-t border-(--es-border) bg-(--es-surface) px-4 py-3">
        <button type="button" onClick={onClear} className="es-btn flex-1">
          Clear filters
        </button>
        <button type="button" onClick={onClose} className="es-btn es-btn-primary flex-1">
          {resultLabel}
        </button>
      </div>
    </dialog>
  );
}
