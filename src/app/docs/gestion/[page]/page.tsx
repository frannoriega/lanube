import { DocsArticle } from "@/components/organisms/manual/docs-article";
import { canCurrentUserViewPage } from "@/lib/manual/private";
import { getManualPage, manualPath } from "@/lib/manual/registry";
import { readManualMarkdown } from "@/lib/manual/source";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

/**
 * Documentación de gestión: **dinámica y protegida**. Cada pedido lee la sesión en el servidor
 * y, solo si tiene alguno de los permisos de la página, lee y envía su texto; si no, se dibuja el
 * aviso de acceso y el markdown ni siquiera se abre (no hay HTML estático ni JavaScript del
 * navegador con este contenido). Mismo dibujo que las públicas (`DocsArticle`).
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ page: string }> };

/** La página de gestión que corresponde al `slug`, o 404 si no existe o no es restringida. */
function find(slug: string) {
  const found = getManualPage("gestion", slug);
  return found?.page.requires ? found : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { page } = await params;
  const found = find(page);
  if (!found) notFound();
  return pageMetadata({
    title: `${found.page.title} · Documentación`,
    description: found.page.summary,
    path: manualPath("gestion", page),
    noindex: true,
  });
}

export default async function GestionDocsPage({ params }: Params) {
  const { page: slug } = await params;
  const found = find(slug);
  if (!found) notFound();
  const { allowed, signedIn } = await canCurrentUserViewPage(found.page);
  return (
    <DocsArticle
      section={found.section}
      page={found.page}
      markdown={allowed ? await readManualMarkdown(found.page) : null}
      locked={allowed ? undefined : { signedIn }}
    />
  );
}
