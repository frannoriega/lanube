"use client";

import { MANUAL, manualPath } from "@/lib/manual/registry";
import Link from "next/link";
import { useDocsAccess } from "./use-docs-access";

/**
 * El inicio de la documentación: cada sección con sus páginas, **solo las que esta persona puede
 * ver** (ver `ManualNav`). Las secciones vacías no se muestran.
 */
export function ManualIndex() {
  const { canSee } = useDocsAccess();
  const sections = MANUAL.map((section) => ({
    ...section,
    pages: section.pages.filter(canSee),
  })).filter((s) => s.pages.length > 0);

  return (
    <div className="mt-12 flex flex-col gap-14">
      {sections.map((section) => (
        <section key={section.slug} aria-labelledby={`s-${section.slug}`}>
          <h2
            id={`s-${section.slug}`}
            className="border-b border-border/40 pb-3 text-2xl font-bold tracking-tight text-la-nube-ink dark:text-foreground"
          >
            {section.title}
          </h2>
          <p className="mt-2 max-w-[75ch] text-muted-foreground">
            {section.description}
          </p>
          <ul className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {section.pages.map((page) => (
              <li key={page.slug}>
                <Link
                  href={manualPath(section.slug, page.slug)}
                  className="group block h-full rounded-xl border border-border/50 bg-card/60 p-4 transition-colors hover:border-la-nube-selected/60 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold text-la-nube-ink group-hover:text-la-nube-selected dark:text-foreground dark:group-hover:text-la-nube-secondary">
                    {page.title}
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                    {page.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
