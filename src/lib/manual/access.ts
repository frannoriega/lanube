import { hasPermission, type PermissionSet } from "@/lib/rbac";
import type { ManualPage } from "./registry";

/**
 * ¿Esta persona puede ver esta página de la documentación? Una página sin `requires` es pública;
 * con `requires` hace falta tener la sesión iniciada y **alguno** de esos permisos
 * (`hasPermission`: un superadministrador los tiene todos). Pura: la usan el índice, el pie de
 * «Anterior/Siguiente» y la puerta de cada página, todos en el navegador (la documentación es
 * estática: no puede leer la sesión en el servidor).
 */
export function canViewManualPage(
  page: Pick<ManualPage, "requires">,
  session: PermissionSet | null | undefined,
): boolean {
  if (!page.requires || page.requires.length === 0) return true;
  return page.requires.some((p) => hasPermission(session, p));
}
