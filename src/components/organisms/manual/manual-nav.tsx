"use client";

import { MANUAL, manualPath } from "@/lib/manual/registry";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDocsAccess } from "./use-docs-access";

/**
 * Índice de la documentación: las secciones y páginas **que esta persona puede ver**, con la
 * página actual resaltada. Una página con `requires` solo aparece con la sesión iniciada y alguno
 * de esos permisos, y una sección sin páginas visibles desaparece entera (la de gestión, para
 * quien no tiene sesión o no tiene permisos de gestión). Lo usan la columna fija del layout
 * (`lg+`) y el panel del teléfono (`DocsMobileNav`).
 */
export function ManualNav({ className }: { className?: string }) {
  const { canSee, status } = useDocsAccess();
  // La página que se está leyendo sale de la URL (`/docs/<sección>/<página>`): el índice vive en
  // el layout, que no conoce los parámetros de la página.
  const [, , sectionSlug, pageSlug] = usePathname().split("/");
  const current = pageSlug
    ? { section: sectionSlug, page: pageSlug }
    : undefined;
  const sections = MANUAL.map((section) => ({
    ...section,
    pages: section.pages.filter(canSee),
  })).filter((s) => s.pages.length > 0);

  return (
    <nav
      aria-label="Índice de la documentación"
      className={cn("text-sm", className)}
    >
      <ul className="flex flex-col gap-7">
        {sections.map((section) => (
          <li key={section.slug}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground/70">
              {section.title}
            </p>
            <ul className="mt-1.5 flex flex-col">
              {section.pages.map((page) => {
                const active =
                  current?.section === section.slug &&
                  current.page === page.slug;
                return (
                  <li key={page.slug}>
                    <Link
                      href={manualPath(section.slug, page.slug)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative block rounded-md px-3 py-1.5 text-[13.5px] leading-snug text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active &&
                          "bg-la-nube-accent/50 font-medium text-la-nube-ink before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-[3px] before:rounded-full before:bg-la-nube-selected dark:bg-la-nube-selected/20 dark:text-foreground dark:before:bg-la-nube-secondary",
                      )}
                    >
                      {page.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
      {status === "unauthenticated" && (
        <p className="mt-6 border-t px-2 pt-4 text-xs text-muted-foreground">
          ¿Integra el equipo de gestión?{" "}
          <Link
            href="/auth/signin?callbackUrl=/docs"
            className="font-medium text-la-nube-selected underline-offset-4 hover:underline dark:text-la-nube-secondary"
          >
            Inicie sesión
          </Link>{" "}
          para consultar la documentación correspondiente a su rol.
        </p>
      )}
    </nav>
  );
}
