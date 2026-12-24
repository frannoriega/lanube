/**
 * Utilidades **puras** sobre el markdown del manual (sin `fs` ni `server-only`, para poder
 * probarlas y usarlas desde los tests).
 */

/**
 * Quita las notas para quien edita (`<!-- … -->`): no tienen que verse en la página
 * (react-markdown no interpreta HTML y las mostraría como texto) ni en el PDF.
 */
export function stripEditorNotes(markdown: string): string {
  return markdown.replace(/<!--[\s\S]*?-->\s*/g, "");
}

/**
 * Quita el `# Título` y la línea en cursiva que lo sigue (con `*` o con `_`: Prettier normaliza a `_`) (la portada del PDF): en la web el
 * título y el resumen los dibuja la cabecera de la página, así que repetirlos sería ruido.
 */
export function stripCover(markdown: string): string {
  return markdown.replace(/^# .+\n+([*_].+[*_]\n+)?/, "");
}

/**
 * Prefijo de las imágenes **privadas**: capturas de pantallas de gestión que solo cita una página
 * restringida (`requires`). No están en `public/`: viven en `src/assets/manual/private/img` y las
 * sirve una ruta que comprueba la sesión y los permisos (`app/docs/gestion/img/[name]`). Las
 * imágenes que cita una página pública (por ejemplo, la guía de reservas y su PDF) son públicas.
 */
export const PRIVATE_IMG_PREFIX = "/docs/gestion/img/";

/** Dónde está en disco (relativo a la raíz del repo) el archivo de una ruta de imagen/diagrama/PDF. */
export function manualAssetFile(ref: string): string {
  return ref.startsWith(PRIVATE_IMG_PREFIX)
    ? `src/assets/manual/private/img/${ref.slice(PRIVATE_IMG_PREFIX.length)}`
    : `public${ref}`;
}

/** Rutas `/manual/…` (imágenes, diagramas, PDF) y las privadas que cita un markdown. */
export function manualAssetRefs(markdown: string): string[] {
  return [
    ...markdown.matchAll(/\]\((\/(?:manual\/|docs\/gestion\/img\/)[^)\s]+)\)/g),
  ].map((m) => m[1]);
}

/** Enlaces internos a otras páginas del manual (`/docs/…`), sin el ancla. */
export function manualPageLinks(markdown: string): string[] {
  return [...markdown.matchAll(/\]\((\/docs(?:\/[^)#\s]*)?)(?:#[^)\s]*)?\)/g)]
    .map((m) => m[1])
    .filter((href) => !href.startsWith(PRIVATE_IMG_PREFIX));
}

/** Un trozo del cuerpo de una página: markdown común o una caja de pestañas. */
export type ManualBlock =
  | { type: "markdown"; text: string }
  | { type: "tabs"; tabs: Array<{ label: string; text: string }> };

/**
 * Parte el markdown de una página en trozos para dibujarla: markdown común y **cajas de
 * pestañas** (una explicación por opción: Claude / ChatGPT, Windows / Mac…, como los ejemplos con
 * pestañas de lenguaje de la documentación de una librería). Sintaxis, en líneas propias:
 *
 *     :::tabs
 *     ::tab Claude
 *     …markdown de la pestaña…
 *     ::tab ChatGPT
 *     …markdown de la pestaña…
 *     :::
 *
 * Agregar una opción es agregar un `::tab`. Dentro de una pestaña va markdown común (sin
 * títulos: no entrarían en «En esta página»). Una caja sin pestañas se descarta.
 */
export function splitManualBlocks(markdown: string): ManualBlock[] {
  const blocks: ManualBlock[] = [];
  let text: string[] = [];
  let tabs: Array<{ label: string; lines: string[] }> | null = null;

  const flushText = () => {
    const joined = text.join("\n").trim();
    if (joined) blocks.push({ type: "markdown", text: joined });
    text = [];
  };

  for (const line of markdown.split("\n")) {
    const trimmed = line.trim();
    if (!tabs && trimmed === ":::tabs") {
      flushText();
      tabs = [];
    } else if (tabs && trimmed === ":::") {
      if (tabs.length > 0) {
        blocks.push({
          type: "tabs",
          tabs: tabs.map((t) => ({
            label: t.label,
            text: t.lines.join("\n").trim(),
          })),
        });
      }
      tabs = null;
    } else if (tabs && trimmed.startsWith("::tab ")) {
      tabs.push({ label: trimmed.slice("::tab ".length).trim(), lines: [] });
    } else if (tabs) {
      tabs.at(-1)?.lines.push(line);
    } else {
      text.push(line);
    }
  }
  // Una caja que nunca se cerró no se pierde: lo que tenía se muestra como pestañas igual.
  if (tabs && tabs.length > 0) {
    blocks.push({
      type: "tabs",
      tabs: tabs.map((t) => ({
        label: t.label,
        text: t.lines.join("\n").trim(),
      })),
    });
  }
  flushText();
  return blocks;
}
