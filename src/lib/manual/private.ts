import "server-only";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { canViewManualPage } from "./access";
import { allManualPages, type ManualPage } from "./registry";
import { readManualMarkdown } from "./source";
import { manualAssetRefs } from "./text";

/**
 * Documentación **restringida** (la de gestión): se entrega solo a quien tiene la sesión iniciada
 * y alguno de los permisos de la página. A diferencia del resto de `/docs` (estático y público),
 * esto se decide **en el servidor, en cada pedido**: el texto de estas páginas no está en el HTML
 * del build, ni en el JavaScript del navegador, y sus capturas no están en `public/`.
 *
 * El índice del cliente (`ManualNav`) también oculta lo que no corresponde, pero eso es solo
 * comodidad; lo que protege es esto.
 */

/** ¿La sesión actual puede ver esta página? (lee la sesión; `false` sin sesión). */
export async function canCurrentUserViewPage(
  page: Pick<ManualPage, "requires">,
): Promise<{ allowed: boolean; signedIn: boolean }> {
  const session = await auth();
  const signedIn = !!session?.userId;
  return { signedIn, allowed: signedIn && canViewManualPage(page, session) };
}

/**
 * Permisos que habilitan una imagen privada: la unión de los `requires` de todas las páginas
 * restringidas que la citan (basta cualquiera). Vacío si ninguna la cita → no se sirve.
 * Se calcula una vez por proceso: el texto de la documentación no cambia mientras corre.
 */
let privateAssetAccess: Map<string, Set<string>> | null = null;

async function loadPrivateAssetAccess(): Promise<Map<string, Set<string>>> {
  if (privateAssetAccess) return privateAssetAccess;
  const map = new Map<string, Set<string>>();
  for (const { page } of allManualPages()) {
    if (!page.requires?.length) continue;
    const md = await readManualMarkdown(page);
    if (!md) continue;
    for (const ref of manualAssetRefs(md)) {
      const set = map.get(ref) ?? new Set<string>();
      for (const p of page.requires) set.add(p);
      map.set(ref, set);
    }
  }
  privateAssetAccess = map;
  return map;
}

/** ¿Esta sesión puede ver la imagen privada `ref` (p. ej. `/docs/gestion/img/x.png`)? */
export async function canCurrentUserViewPrivateAsset(
  ref: string,
): Promise<boolean> {
  const session = await auth();
  if (!session?.userId) return false;
  const required = (await loadPrivateAssetAccess()).get(ref);
  if (!required || required.size === 0) return false;
  return [...required].some((p) =>
    hasPermission(session, p as Parameters<typeof hasPermission>[1]),
  );
}
