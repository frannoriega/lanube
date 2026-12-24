"use client";

import { allManualPages, manualPath } from "@/lib/manual/registry";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useDocsAccess } from "./use-docs-access";

/**
 * «Anterior / Siguiente» al pie de cada página, entre las páginas **que esta persona puede ver**:
 * no la manda a una página de una función que no tiene.
 */
export function DocsPrevNext({
  section,
  page,
}: {
  section: string;
  page: string;
}) {
  const { canSee } = useDocsAccess();
  const visible = allManualPages().filter(
    (e) =>
      canSee(e.page) || (e.section.slug === section && e.page.slug === page),
  );
  const i = visible.findIndex(
    (e) => e.section.slug === section && e.page.slug === page,
  );
  const previous = i > 0 ? visible[i - 1] : null;
  const next = i >= 0 && i < visible.length - 1 ? visible[i + 1] : null;
  if (!previous && !next) return null;

  return (
    <nav
      aria-label="Otras páginas de la documentación"
      className="mt-16 grid gap-4 border-t border-border/50 pt-8 sm:grid-cols-2"
    >
      {previous ? (
        <Link
          href={manualPath(previous.section.slug, previous.page.slug)}
          className="group flex flex-col gap-1 rounded-xl border border-border/50 bg-card/60 p-4 transition-colors hover:border-la-nube-selected/60 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowLeft className="size-3" aria-hidden /> Anterior
          </span>
          <span className="font-medium text-la-nube-ink group-hover:text-la-nube-selected dark:text-foreground dark:group-hover:text-la-nube-secondary">
            {previous.page.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link
          href={manualPath(next.section.slug, next.page.slug)}
          className="group flex flex-col items-end gap-1 rounded-xl border border-border/50 bg-card/60 p-4 text-right transition-colors hover:border-la-nube-selected/60 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:col-start-2"
        >
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            Siguiente <ArrowRight className="size-3" aria-hidden />
          </span>
          <span className="font-medium text-la-nube-ink group-hover:text-la-nube-selected dark:text-foreground dark:group-hover:text-la-nube-secondary">
            {next.page.title}
          </span>
        </Link>
      )}
    </nav>
  );
}
