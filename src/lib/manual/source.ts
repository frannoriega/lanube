import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ManualPage } from "./registry";
import { stripEditorNotes } from "./text";

/**
 * El markdown de una página del manual, leído del disco. Igual que las novedades
 * (`changelog/source.ts`): las páginas de `/docs` se generan completas en el build, y los `.md`
 * viajan con el bundle (`outputFileTracingIncludes` en `next.config.ts`) por si alguna se
 * regenera en el servidor. `null` si no se pudo leer.
 */
export async function readManualMarkdown(
  page: ManualPage,
): Promise<string | null> {
  try {
    const raw = await readFile(
      path.join(process.cwd(), "src/assets/manual", page.file),
      "utf8",
    );
    return stripEditorNotes(raw);
  } catch {
    return null;
  }
}
