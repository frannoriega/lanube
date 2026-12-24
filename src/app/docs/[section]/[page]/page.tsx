import { DocsArticle } from "@/components/organisms/manual/docs-article";
import {
  allManualPages,
  getManualPage,
  manualPath,
} from "@/lib/manual/registry";
import { readManualMarkdown } from "@/lib/manual/source";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

/**
 * Las páginas **públicas** del registro se generan en el build; una que no está en el registro es
 * 404 sin intentar renderizarla. Estática pura, como `/changelog/[version]`. Las restringidas
 * (`requires`: la documentación de gestión) **no** se generan acá: las entrega, tras comprobar la
 * sesión y los permisos, `app/docs/gestion/[page]` (ver `lib/manual/private.ts`).
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return allManualPages()
    .filter(({ page }) => !page.requires)
    .map(({ section, page }) => ({
      section: section.slug,
      page: page.slug,
    }));
}

type Params = { params: Promise<{ section: string; page: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section, page } = await params;
  const found = getManualPage(section, page);
  if (!found || found.page.requires) notFound();
  return pageMetadata({
    title: `${found.page.title} · Documentación`,
    description: found.page.summary,
    path: manualPath(section, page),
  });
}

export default async function ManualPage({ params }: Params) {
  const { section: sectionSlug, page: pageSlug } = await params;
  const found = getManualPage(sectionSlug, pageSlug);
  if (!found || found.page.requires) notFound();
  const markdown = await readManualMarkdown(found.page);
  return (
    <DocsArticle
      section={found.section}
      page={found.page}
      markdown={markdown}
    />
  );
}
