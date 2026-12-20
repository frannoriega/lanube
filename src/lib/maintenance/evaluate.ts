/**
 * Reglas de mantenimiento (milestone 22), **puras**: reciben las ventanas y el momento, no
 * tocan la base ni el reloj. Las usan el middleware (bloquear), el servidor (omitir correos,
 * tools del conector, cron) y el cliente (aviso y formularios). Seguras para el cliente.
 */
import {
  ALL_AREA,
  AUDIENCE_NO_ROLE,
  MAINTENANCE_AREAS,
  READ_ONLY_EXEMPT_PREFIXES,
  areaSupportsAudience,
  isMaintenanceArea,
  type MaintenanceAreaId,
  type MaintenanceMode,
} from "./areas";

/** Una ventana tal como viaja al cliente y al middleware (todo serializable, ms UNIX). */
export type MaintenanceWindowView = {
  id: string;
  title: string;
  reasonMd: string;
  mode: MaintenanceMode;
  areas: string[];
  /**
   * A quién aplica (milestone 47): claves de rol o `AUDIENCE_NO_ROLE`. **Vacía = todas las
   * personas.** Solo la respetan las áreas con `supportsAudience`.
   */
  audience: string[];
  startsAt: number | null;
  endsAt: number | null;
  endedAt: number | null;
};

export type WindowState = "scheduled" | "active" | "ended";

/**
 * ¿En qué momento de su vida está la ventana? Terminó si se la finalizó a mano o pasó su
 * fin; es futura si todavía no llegó su inicio; si no, está vigente. Los extremos nulos son
 * "sin límite". El fin es exclusivo (a las `endsAt` ya no rige) y el inicio inclusivo.
 */
export function windowState(
  w: Pick<MaintenanceWindowView, "startsAt" | "endsAt" | "endedAt">,
  nowMs: number,
): WindowState {
  if (w.endedAt != null && w.endedAt <= nowMs) return "ended";
  if (w.endsAt != null && w.endsAt <= nowMs) return "ended";
  if (w.startsAt != null && w.startsAt > nowMs) return "scheduled";
  return "active";
}

/** Una ventana más el estado que el servidor calculó al armar la respuesta. */
export type StatefulWindow = MaintenanceWindowView & { state: WindowState };

/** Lo que devuelve `GET /api/maintenance` (y lo que consume el middleware). */
export type MaintenanceSnapshot = {
  /** Reloj del servidor al armarlo. */
  now: number;
  /** Solo vigentes y próximas (las terminadas no viajan). */
  windows: StatefulWindow[];
};

export const EMPTY_SNAPSHOT: MaintenanceSnapshot = { now: 0, windows: [] };

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** ¿`pathname` es `prefix` o cuelga de él? (`/api/forms` sí es de `/api/forms/x`, no de `/api/formsx`). */
export function pathMatches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Vigentes (no futuras ni terminadas). */
function activeWindows(windows: readonly StatefulWindow[]): StatefulWindow[] {
  return windows.filter((w) => w.state === "active");
}

/**
 * La ventana que frena este pedido a la API, o `null` si pasa. Orden de severidad: gana la
 * primera que bloquea; el mensaje que se muestra es el de esa ventana.
 *
 * - `all` + solo lectura: frena todo método que escribe, salvo las rutas exentas.
 * - un área de rutas + `READ_ONLY`: frena lo que escribe bajo sus prefijos.
 * - un área de rutas + `UNAVAILABLE`: frena **cualquier** método bajo sus prefijos.
 * - `NOTICE` nunca frena.
 */
export function findBlockingWindow(
  windows: readonly StatefulWindow[],
  method: string,
  pathname: string,
): StatefulWindow | null {
  const isWrite = !SAFE_METHODS.has(method.toUpperCase());
  const blocking = activeWindows(windows).filter((w) => w.mode !== "NOTICE");

  // Primero las ventanas de un área concreta: si dos frenan el mismo pedido, el mensaje
  // útil es el específico («el correo está caído»), no el genérico de la solo lectura global.
  for (const w of blocking) {
    for (const areaId of w.areas) {
      if (areaId === ALL_AREA || !isMaintenanceArea(areaId)) continue;
      const area = MAINTENANCE_AREAS[areaId];
      if (area.effect !== "paths") continue;
      if (!area.paths.some((p) => pathMatches(pathname, p))) continue;
      if (w.mode === "UNAVAILABLE" || isWrite) return w;
    }
  }

  // Después la solo lectura global, salvo en las rutas exentas.
  if (
    isWrite &&
    !READ_ONLY_EXEMPT_PREFIXES.some((p) => pathMatches(pathname, p))
  ) {
    return blocking.find((w) => w.areas.includes(ALL_AREA)) ?? null;
  }
  return null;
}

/**
 * Quién mira o pide (milestone 47): lo mínimo para decidir si una ventana con audiencia le
 * aplica. `roleKey` es la clave de su rol (`null` = cuenta sin rol).
 */
export type Viewer = { roleKey: string | null; isSuperadmin: boolean };

/**
 * ¿Una ventana con esta `audience` le aplica a `viewer`? **Un superadmin nunca queda
 * afectado** (decisión del usuario, milestone 47), ni con la audiencia vacía ni nombrándolo.
 * Sin `viewer` (visita anónima) no se puede saber: no aplica. Vacía = todas las demás personas.
 */
export function audienceApplies(
  audience: readonly string[],
  viewer: Viewer | null,
): boolean {
  if (!viewer || viewer.isSuperadmin) return false;
  if (audience.length === 0) return true;
  return audience.includes(viewer.roleKey ?? AUDIENCE_NO_ROLE);
}

/**
 * ¿La ventana afecta a `viewer` **en esta área**? Las áreas sin audiencia (todas las de rutas
 * y `event-emails`) afectan a cualquiera, como siempre; las que la admiten se filtran con
 * {@link audienceApplies}.
 */
function windowHitsArea(
  w: StatefulWindow,
  areaId: MaintenanceAreaId,
  viewer: Viewer | null,
): boolean {
  if (!w.areas.includes(areaId)) return false;
  return areaSupportsAudience(areaId)
    ? audienceApplies(w.audience, viewer)
    : true;
}

/**
 * ¿Hay una ventana vigente que impide **escribir** en esta área? Es lo que mira un
 * formulario para deshabilitarse y mostrar el motivo antes de que alguien lo complete. La
 * solo lectura global (`all`) cuenta para las áreas de rutas, no para las `code`. Para un
 * área con audiencia hace falta `viewer` (quién mira); sin él no hay bloqueo que mostrar.
 */
export function findWriteBlockForArea(
  windows: readonly StatefulWindow[],
  areaId: MaintenanceAreaId,
  viewer: Viewer | null = null,
): StatefulWindow | null {
  const area = MAINTENANCE_AREAS[areaId];
  const blocking = activeWindows(windows).filter((w) => w.mode !== "NOTICE");

  // La ventana propia del área gana sobre la global (mismo criterio que `findBlockingWindow`).
  const own = blocking.find((w) => windowHitsArea(w, areaId, viewer));
  if (own) return own;

  if (area.effect !== "paths") return null;
  // La global cuenta salvo que las rutas del área estén todas exentas de la solo lectura.
  const exempt = area.paths.every((p) =>
    READ_ONLY_EXEMPT_PREFIXES.some((e) => pathMatches(p, e)),
  );
  return exempt
    ? null
    : (blocking.find((w) => w.areas.includes(ALL_AREA)) ?? null);
}

/**
 * ¿El área está apagada por una ventana con modo distinto de `NOTICE`? Para las áreas
 * `code` (los correos de eventos, las reservas de usuarios): `READ_ONLY` y `UNAVAILABLE`
 * significan lo mismo, "no se hace". Si el área admite audiencia, `viewer` es **obligatorio**
 * a propósito: quien llama tiene que decir a quién se lo pregunta (un superadmin siempre da
 * `false`). Para las demás se ignora.
 */
export function isAreaSuspended(
  windows: readonly StatefulWindow[],
  areaId: MaintenanceAreaId,
  viewer?: Viewer | null,
): boolean {
  return activeWindows(windows).some(
    (w) => w.mode !== "NOTICE" && windowHitsArea(w, areaId, viewer ?? null),
  );
}

/** ¿Hay solo lectura global vigente? (El cron y las tools de escritura del conector lo miran.) */
export function isGlobalReadOnly(
  windows: readonly StatefulWindow[],
): StatefulWindow | null {
  return (
    activeWindows(windows).find(
      (w) => w.mode !== "NOTICE" && w.areas.includes(ALL_AREA),
    ) ?? null
  );
}

/** Una opción de la audiencia en el formulario: un rol (no superadmin) con su nombre legible. */
export type AudienceRoleOption = { key: string; name: string };

/**
 * La audiencia en lenguaje llano, para el formulario, el panel y la auditoría. Vacía = «Todas
 * las personas»; nunca lista a un superadmin (no se lo afecta, y se aclara). Una clave que ya
 * no existe se muestra tal cual.
 */
export function describeAudience(
  audience: readonly string[],
  roleName: (key: string) => string | null = () => null,
): string {
  if (audience.length === 0) return "Todas las personas (menos superadmin)";
  return audience
    .map((a) =>
      a === AUDIENCE_NO_ROLE
        ? "Cuentas sin rol (usuarios)"
        : (roleName(a) ?? a),
    )
    .join(", ");
}

/** Dónde se dibuja el aviso (milestone 47). */
export type BannerPlacement = "public" | "auth" | "management";

/**
 * ¿Es una ventana «de miembros»? Es decir, con audiencia, o que solo toca áreas que la
 * admiten (hoy, la pausa de reservas): no tiene sentido anunciarla a quien visita la landing.
 */
export function isMemberOnlyWindow(
  w: Pick<MaintenanceWindowView, "areas" | "audience">,
): boolean {
  return (
    w.audience.length > 0 ||
    (w.areas.length > 0 && w.areas.every(areaSupportsAudience))
  );
}

/**
 * Las ventanas que se muestran en un lugar para quien mira.
 *
 * - `public` y `management`: las comunes, siempre (como antes). Las «de miembros» nunca en lo
 *   público; dentro de la app solo para quien pertenece a la audiencia.
 * - `auth` (pantallas de ingreso): **solo** las «de miembros», para cualquiera (todavía no se
 *   sabe quién es). Las comunes ya se avisan ahí con el aviso del formulario que apagan
 *   (`AreaMaintenanceNotice`): no se duplican.
 */
export function windowsForPlacement(
  windows: readonly StatefulWindow[],
  placement: BannerPlacement,
  viewer: Viewer | null,
): StatefulWindow[] {
  return windows.filter((w) => {
    const memberOnly = isMemberOnlyWindow(w);
    if (placement === "auth") return memberOnly;
    if (!memberOnly) return true;
    if (placement === "public") return false;
    return audienceApplies(w.audience, viewer);
  });
}

/** Texto 503 para la persona que chocó con una ventana. Apto para mostrar tal cual. */
export function blockedMessage(
  w: Pick<MaintenanceWindowView, "title" | "mode">,
) {
  return w.mode === "UNAVAILABLE"
    ? `Esta función no está disponible por mantenimiento: ${w.title}.`
    : `El sitio está en modo solo lectura por mantenimiento (${w.title}). Podés ver tu información, pero no hacer cambios por ahora.`;
}

/**
 * Texto para quien chocó con la pausa de reservas de usuarios (área `user-reservations`).
 * Dice qué sigue andando, porque «no se puede» a secas hace pensar que se rompió la cuenta.
 */
export function userReservationsPausedMessage(
  w: Pick<MaintenanceWindowView, "title">,
): string {
  return `Por ahora no se pueden pedir reservas nuevas (${w.title}). Podés seguir viendo y cancelando las tuyas.`;
}

/** Código que acompaña al 503 para que el cliente lo reconozca. */
export const MAINTENANCE_CODE = "MAINTENANCE";
