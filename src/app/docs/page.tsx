import { ManualIndex } from "@/components/organisms/manual/manual-index";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Documentación",
  description:
    "Instrucciones de uso de La Nube: solicitud de reservas, inscripción a eventos y, para el equipo de gestión, resolución de reservas, organización de eventos y publicación de noticias.",
  path: "/docs",
});

/**
 * Inicio de la documentación (`/docs`). Estática pura, como `/changelog`: no lee nada del pedido
 * ni de la base (`src/lib/cache/public-cache.test.ts`). Es un índice para encontrar la página
 * que se busca, no una portada: título corto y, debajo, cada sección con sus páginas.
 */
export default function DocsHomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 lg:px-12">
      <h1 className="text-balance text-3xl font-bold tracking-tight text-la-nube-ink sm:text-[2.5rem] sm:leading-[1.1] dark:text-foreground">
        Documentación
      </h1>
      <p className="mt-4 max-w-[65ch] text-[1.15rem] leading-8 text-muted-foreground">
        Funcionamiento del sistema de La Nube, explicado paso a paso y con
        imágenes de la aplicación. Seleccione la sección que corresponda a su
        caso: uso del sistema o gestión.
      </p>
      <ManualIndex />
    </div>
  );
}
