"use client";

import { canViewManualPage } from "@/lib/manual/access";
import type { ManualPage } from "@/lib/manual/registry";
import { useSession } from "next-auth/react";

/**
 * Qué puede ver quien está leyendo la documentación. La sesión se pide desde el navegador (el
 * sitio es estático): `status` es `loading` hasta que responde. Mientras tanto `canSee` solo deja
 * pasar lo público, así una página restringida nunca «parpadea» para quien no corresponde.
 */
export function useDocsAccess() {
  const { data, status } = useSession();
  return {
    status,
    signedIn: status === "authenticated",
    canSee: (page: Pick<ManualPage, "requires">) =>
      canViewManualPage(page, status === "authenticated" ? data : null),
  };
}
