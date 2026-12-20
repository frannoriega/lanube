"use client";

import { UserContext } from "@/components/providers/user";
import { useApi } from "@/hooks/use-api";
import { invalidateApi } from "@/lib/api/client";
import type { MaintenanceAreaId } from "@/lib/maintenance/areas";
import {
  findWriteBlockForArea,
  type MaintenanceSnapshot,
  type StatefulWindow,
  type Viewer,
} from "@/lib/maintenance/evaluate";
import { createContext, useContext, useEffect } from "react";

/**
 * Evento que dispara `src/lib/api/client.ts` cuando una acción choca con un 503 de
 * mantenimiento: el aviso se actualiza al instante en vez de esperar al próximo sondeo.
 */
export const MAINTENANCE_REFRESH_EVENT = "lanube:maintenance-refresh";

const EMPTY: StatefulWindow[] = [];
const MaintenanceContext = createContext<StatefulWindow[]>(EMPTY);

/**
 * Trae las ventanas de mantenimiento vigentes y próximas (`GET /api/maintenance`, público) y
 * las comparte con el aviso del sitio y con los formularios que se deshabilitan. Se actualiza
 * cada minuto. Si la consulta falla no se muestra nada: un aviso de mantenimiento nunca debe
 * ser la causa de un error en pantalla.
 */
export function MaintenanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, refetch } = useApi<MaintenanceSnapshot>("/api/maintenance", {
    ttlMs: 30_000,
    refreshIntervalMs: 60_000,
  });

  useEffect(() => {
    const onRefresh = () => {
      invalidateApi("/api/maintenance");
      void refetch();
    };
    window.addEventListener(MAINTENANCE_REFRESH_EVENT, onRefresh);
    return () =>
      window.removeEventListener(MAINTENANCE_REFRESH_EVENT, onRefresh);
  }, [refetch]);

  return (
    <MaintenanceContext.Provider value={data?.windows ?? EMPTY}>
      {children}
    </MaintenanceContext.Provider>
  );
}

/** Las ventanas vigentes y próximas. */
export function useMaintenanceWindows(): StatefulWindow[] {
  return useContext(MaintenanceContext);
}

/**
 * Quién mira, para las ventanas con audiencia (milestone 47): sale del usuario que resuelven
 * los layouts de `/user` y `/admin`. `null` en el sitio público y en el ingreso (no se sabe).
 */
export function useMaintenanceViewer(): Viewer | null {
  const user = useContext(UserContext);
  if (!user) return null;
  return { roleKey: user.roleKey, isSuperadmin: user.isSuperadmin };
}

/**
 * La ventana vigente que impide escribir en `area` (o `null`). Un formulario la usa para
 * deshabilitar su botón y mostrar el motivo **antes** de que la persona lo complete. En las
 * áreas con audiencia solo aparece para quien pertenece a ella (y nunca para un superadmin).
 */
export function useAreaWriteBlock(
  area: MaintenanceAreaId,
): StatefulWindow | null {
  const windows = useContext(MaintenanceContext);
  const viewer = useMaintenanceViewer();
  return findWriteBlockForArea(windows, area, viewer);
}
