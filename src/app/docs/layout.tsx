import LogoLaNube from "@/components/atoms/logos/lanube";
import { ThemeToggle } from "@/components/molecules/theme";
import { DocsMobileNav } from "@/components/organisms/manual/docs-mobile-nav";
import { ManualNav } from "@/components/organisms/manual/manual-nav";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ThemeProvider } from "next-themes";
import { SessionProvider } from "@/components/providers/session";

/**
 * Cascarón de la documentación (`/docs`). **No usa el layout del sitio público** (sin encabezado
 * flotante, sin pie, sin fondo de partículas, sin `Container`): es un lugar para leer, no para
 * presentar La Nube. Barra fina arriba, índice fijo a la izquierda y todo el ancho restante para
 * el texto; cada página decide qué hay a la derecha («En esta página»).
 *
 * La sesión se pide desde el navegador (`SessionProvider` sin `session`, como en el sitio
 * público): el índice y las páginas de gestión se muestran según los permisos de quien lee.
 *
 * Igual que el sitio público, tiene que seguir siendo estático: nada que dependa del pedido
 * (`src/lib/cache/public-cache.test.ts` también mira esta carpeta). El tema es el de `next-themes`
 * con la misma clave que el resto del sitio, así que la elección de la persona se conserva.
 */
export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="la-nube-theme"
    >
      <SessionProvider>
        <div className="flex min-h-[100svh] flex-col bg-background">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm"
          >
            Saltar al contenido
          </a>
          <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b border-border/50 bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 lg:px-6">
            <DocsMobileNav>
              <ManualNav />
            </DocsMobileNav>
            <Link
              href="/docs"
              className="flex items-center gap-3"
              aria-label="Documentación de La Nube, inicio"
            >
              <LogoLaNube size={84} />
              <span
                className="hidden h-5 w-px bg-border sm:block"
                aria-hidden
              />
              <span className="hidden text-sm font-semibold text-la-nube-ink sm:block dark:text-foreground">
                Documentación
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <Link
                href="/"
                className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Ir al sitio
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
              <ThemeToggle />
            </div>
          </header>
          <div className="flex flex-1">
            <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-border/50 bg-card/50 px-3 py-6 lg:block">
              <ManualNav />
            </aside>
            <main id="main-content" className="min-w-0 flex-1">
              {children}
            </main>
          </div>
        </div>
      </SessionProvider>
    </ThemeProvider>
  );
}
