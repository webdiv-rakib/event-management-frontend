import { formatTaka } from "@/lib/checkout";

export interface SummaryLine {
  key: string;
  label: string;
  amount: number;
}

interface OrderSummaryProps {
  lines: SummaryLine[];
  promo: React.ReactNode;
  subtotal: number;
  discount: number;
  /** Shown only when the API returns a service fee. */
  serviceFee: number | null;
  total: number;
  note?: string;
}

export function OrderSummary({
  lines,
  promo,
  subtotal,
  discount,
  serviceFee,
  total,
  note,
}: OrderSummaryProps) {
  return (
    <aside aria-labelledby="summary-heading" className="es-card flex flex-col gap-3.5 p-5 sm:p-[22px]">
      <h2 id="summary-heading" className="text-[17px] font-bold">Order summary</h2>

      {lines.length === 0 ? (
        <p className="text-sm text-(--es-muted)">No tickets selected yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {lines.map((l) => (
            <li key={l.key} className="flex justify-between gap-3 text-sm">
              <span className="min-w-0">{l.label}</span>
              <b className="shrink-0">{formatTaka(l.amount)}</b>
            </li>
          ))}
        </ul>
      )}

      {promo}

      <dl className="flex flex-col gap-2 border-t border-(--es-border-divider) pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-(--es-muted)">Subtotal</dt>
          <dd>{formatTaka(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-(--es-muted)">Discount</dt>
            <dd className="text-(--es-success-text)">−{formatTaka(discount)}</dd>
          </div>
        )}
        {serviceFee !== null && (
          <div className="flex justify-between">
            <dt className="text-(--es-muted)">Service fee</dt>
            <dd>{formatTaka(serviceFee)}</dd>
          </div>
        )}
        <div className="flex justify-between pt-1.5 text-lg font-bold">
          <dt>Total</dt>
          <dd aria-live="polite">{formatTaka(total)}</dd>
        </div>
      </dl>
      {note && <p className="text-xs text-(--es-muted)">{note}</p>}
    </aside>
  );
}
