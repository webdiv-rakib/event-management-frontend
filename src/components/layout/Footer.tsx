import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { FOOTER_COLUMNS, ROUTES } from "@/config/navigation";

export function Footer() {
  return (
    <footer className="border-t border-(--es-border) bg-(--es-surface)">
      <div className="mx-auto flex max-w-[1320px] flex-wrap gap-10 px-4 py-8 sm:px-6 lg:px-10">
        <div className="min-w-[220px] flex-1">
          <Logo href={ROUTES.HOME} size="sm" />
          <p className="mt-3 max-w-[260px] text-sm leading-relaxed text-(--es-muted)">
            Event management and ticketing platform by Team HexaCore.
          </p>
        </div>

        <div className="grid min-w-0 basis-full flex-[2] grid-cols-2 gap-8 sm:grid-cols-3 md:basis-0">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-(--es-muted)">
                {column.title}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm font-medium text-(--es-secondary) transition hover:text-(--es-link)"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1320px] px-4 pb-6 text-xs text-(--es-muted) sm:px-6 lg:px-10">
        <p>&copy; 2027 EventSphere &middot; Team HexaCore (KZ7-09)</p>
      </div>
    </footer>
  );
}
