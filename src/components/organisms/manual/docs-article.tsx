import { Markdown } from "@/components/molecules/markdown";
import { DocsLocked } from "@/components/organisms/manual/docs-locked";
import { DocsPrevNext } from "@/components/organisms/manual/docs-prev-next";
import { DocsTabs } from "@/components/organisms/manual/docs-tabs";
import { TableOfContents } from "@/components/organisms/policies/table-of-contents";
import type { ManualPage, ManualSection } from "@/lib/manual/registry";
import { splitManualBlocks, stripCover } from "@/lib/manual/text";
import { readingMinutes } from "@/lib/news/reading-time";
import { formatPolicyDate } from "@/lib/policies/format";
import { Download } from "lucide-react";
import Link from "next/link";

/** `id` del cuerpo: lo lee «En esta página» para armar su lista de títulos. */
const BODY_ID = "docs-body";

/**
 * Estilo del texto: el de un manual, no el de un artículo. Cuerpo de 16 px con interlineado
 * cómodo, títulos con filete, capturas a todo el ancho de la columna con borde y sombra suave.
 * Los párrafos y las listas se limitan a ~75 caracteres por línea (leer renglones larguísimos
 * cansa); las capturas, las tablas y los avisos usan **todo** el ancho de la columna.
 */
const BODY_CLASSES = [
  "space-y-5 text-[1.0625rem] leading-[1.7]",
  "[&_strong]:font-semibold [&_strong]:text-foreground",
  // Títulos: en el azul de marca (como el de la página) y con un filete suave.
  "[&_h3]:mt-14 [&_h3]:scroll-mt-24 [&_h3]:border-b [&_h3]:border-border/40 [&_h3]:pb-3 [&_h3]:text-2xl [&_h3]:font-bold [&_h3]:leading-tight [&_h3]:tracking-tight [&_h3]:text-la-nube-ink dark:[&_h3]:text-foreground sm:[&_h3]:text-[1.65rem] [&>h3:first-child]:mt-0",
  "[&_h4]:mt-10 [&_h4]:scroll-mt-24 [&_h4]:text-xl [&_h4]:font-semibold [&_h4]:text-la-nube-ink dark:[&_h4]:text-foreground",
  "[&_h3+*]:!mt-5",
  // Listas con la viñeta en el azul de marca.
  "[&_ul]:space-y-2 [&_ol]:space-y-2 [&_li]:pl-1.5 [&_li::marker]:text-la-nube-selected dark:[&_li::marker]:text-la-nube-secondary",
  "[&_a]:underline-offset-4 [&_a]:decoration-la-nube-selected/40 [&_a]:decoration-1 hover:[&_a]:decoration-current hover:[&_a]:decoration-2",
  // Avisos: caja con tinte y borde completo (sin franja lateral: el diseño de marca no la usa).
  "[&_blockquote]:my-6 [&_blockquote]:rounded-xl [&_blockquote]:border [&_blockquote]:border-la-nube-primary/25 [&_blockquote]:bg-la-nube-accent/35 [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote]:text-base [&_blockquote]:leading-7 [&_blockquote]:text-foreground dark:[&_blockquote]:bg-la-nube-selected/15 [&_blockquote>*:last-child]:mb-0 [&_blockquote>p+p]:mt-2",
  // Capturas: mismo ancho que el texto, con borde y sombra suaves.
  "[&_img]:w-full [&_img]:rounded-xl [&_img]:border [&_img]:border-border/40 [&_img]:bg-white [&_img]:shadow-md dark:[&_img]:brightness-95",
  // Tablas: caja redondeada que ocupa la columna, con cabecera discreta.
  "[&_table]:my-6 [&_table]:!table [&_table]:!w-full [&_table]:border-y [&_table]:border-border/40 [&_table]:text-sm [&_td:first-child]:whitespace-nowrap [&_th:first-child]:whitespace-nowrap [&_th]:bg-muted/60 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-left [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted-foreground [&_td]:border-t [&_td]:border-border/30 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top",
  "[&_code]:rounded-md [&_code]:border [&_code]:border-border/40 [&_code]:bg-card/70 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.875em]",
].join(" ");

/**
 * El dibujo de una página de la documentación (estática o restringida). Sin tarjetas ni márgenes de «sitio»: la columna del texto ocupa
 * el ancho que queda entre el índice (en el layout) y, desde `xl`, «En esta página». Los `##` del
 * markdown llegan como `<h3>` (el `Markdown` baja un nivel) y llevan `id` (`headingIds`).
 */
export function DocsArticle({
  section,
  page,
  markdown,
  locked,
}: {
  section: Pick<ManualSection, "slug" | "title">;
  page: ManualPage;
  /** El markdown ya leído; `null` si no se pudo leer. Ignorado si `locked`. */
  markdown: string | null;
  /** `undefined`: se muestra el texto. Si no, la página está bloqueada para esta persona. */
  locked?: { signedIn: boolean };
}) {
  const body = !locked && markdown ? stripCover(markdown) : null;
  const minutes = body ? readingMinutes(body) : null;

  return (
    <div className="mx-auto flex w-full max-w-[76rem] gap-12 px-5 py-10 sm:px-8 lg:px-12">
      <div className="min-w-0 max-w-4xl flex-1">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Link href="/docs" className="hover:text-foreground hover:underline">
            Documentación
          </Link>
          <span aria-hidden>/</span>
          <span>{section.title}</span>
        </p>
        <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight text-la-nube-ink sm:text-[2.5rem] sm:leading-[1.1] dark:text-foreground">
          {page.title}
        </h1>
        <p className="mt-4 max-w-[65ch] text-[1.15rem] leading-8 text-muted-foreground">
          {page.summary}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/50 pb-8 text-[13px] text-muted-foreground">
          <span>Revisada el {formatPolicyDate(page.updated)}</span>
          {minutes !== null && (
            <>
              <span aria-hidden>·</span>
              <span>{minutes} min de lectura</span>
            </>
          )}
          {page.pdf && (
            <a
              href={page.pdf.href}
              className="flex items-center gap-1.5 font-medium text-la-nube-selected underline-offset-4 hover:underline dark:text-la-nube-secondary"
            >
              <Download className="size-4" aria-hidden />
              {page.pdf.label}
            </a>
          )}
        </div>

        {locked ? (
          <DocsLocked signedIn={locked.signedIn} />
        ) : (
          <>
            {body ? (
              <article id={BODY_ID} className="mt-10">
                {splitManualBlocks(body).map((block, i) =>
                  block.type === "markdown" ? (
                    <Markdown
                      key={i}
                      headingIds
                      zoomImages
                      className={BODY_CLASSES}
                    >
                      {block.text}
                    </Markdown>
                  ) : (
                    <DocsTabs
                      key={i}
                      tabs={block.tabs.map((t) => ({
                        label: t.label,
                        content: (
                          <Markdown
                            zoomImages
                            className="space-y-3 text-base leading-7 [&_ol]:space-y-1.5"
                          >
                            {t.text}
                          </Markdown>
                        ),
                      }))}
                    />
                  ),
                )}
              </article>
            ) : (
              <p className="mt-8 rounded-lg border p-6 text-muted-foreground">
                No pudimos cargar esta página. {page.summary}
              </p>
            )}
          </>
        )}

        <DocsPrevNext section={section.slug} page={page.slug} />
      </div>
      <aside className="hidden w-52 shrink-0 xl:block">
        <div className="sticky top-20">
          {!locked && (
            <TableOfContents
              targetId={BODY_ID}
              selector="h3[id]"
              label="En esta página"
            />
          )}
        </div>
      </aside>
    </div>
  );
}
