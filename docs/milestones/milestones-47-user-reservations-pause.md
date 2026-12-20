# Milestone 47 — Pausa de reservas de usuarios (y «audiencia» en el mantenimiento)

**Estado:** done (2026-12-20), versión 1.4.0. Implementado en varios commits atómicos; ver «Qué se hizo y en qué difiere del plan».

## Pedido

Pausar **todas las reservas hechas por usuarios** (las cuentas **sin rol**; no admins ni ningún otro
rol). Es **temporal**: la dirección quiere trabajar las políticas y el reglamento de reservas. Tiene
que ser **reversible** (hay que volver a habilitarlas, idealmente con un clic y sin deploy).

El usuario propuso apoyarse en el modo mantenimiento, con dos condiciones:

1. El aviso no debe molestar en la landing: solo en las pantallas de ingreso y después de ingresar.
2. Si el mantenimiento gana un concepto de **audiencia** (a quién aplica), que sea de **selección
   múltiple** y que **vacío = todos**.

## Qué encontramos en el código (2026-12-20)

- **Reservar no tiene permiso propio.** La web (`POST /api/resources/[spaceId]`) y el conector MCP
  (`request_reservation`) terminan en `requestUserReservation()`
  (`src/lib/reservations/user-actions.ts`); la ruta solo exige `requireActiveSession()`. Los admins
  reservan por el mismo camino que los usuarios, así que «todos menos los usuarios» no se puede decir
  con los permisos de hoy.
- **El mantenimiento se aplica en el borde y falla abierto.** `src/middleware.ts` lee las ventanas
  con un `fetch` cacheado 15 s a `GET /api/maintenance?fresh=1`; si no pudo leer, el pedido pasa.
  Está bien para «migrando el servidor», pero **mal para «los usuarios no deben reservar»**: un
  tropiezo de esa lectura dejaría reservar en silencio.
- **El mantenimiento no sabe quién pregunta.** Decide por método + ruta. El JWT del middleware trae
  `permissions` e `isSuperadmin`, no el rol; saber el rol en el borde exigiría cambiar el token.
- **Una cuenta nueva queda con `roleId = null`** (el alta no lo asigna; `NULL` = nivel base,
  milestone 9). Ojo: la migración `20260924000000_dynamic_roles` pasó a **todas las cuentas
  anteriores** a la fila `USER` («Usuario») y esa fila sigue existiendo, así que en producción puede
  haber cuentas con la fila `USER` además de las `NULL`. La audiencia «Cuentas sin rol» (`@none`)
  solo alcanza a las `NULL`; el seed de desarrollo (`u1…u30`) **ya no usa la fila `USER`** (2026-12-21)
  y crea esas cuentas sin rol, como el alta. Quien tenga cuentas con la fila `USER` en producción
  las pasa a «sin rol» (o la tilda también en la audiencia).
- **Ya existe el patrón que necesitamos:** las áreas `effect: "code"` (hoy `event-emails`) no son
  rutas: el código del servidor consulta la ventana en el punto exacto
  (`areEventEmailsSuspended()`).

## Decisión

**Una ventana de mantenimiento con un área nueva de tipo `code` (`user-reservations`) y una
«audiencia» opcional por ventana.** La comprobación vive en `requestUserReservation()`, el único
punto por el que pasan la web y el conector, y lee la base directamente (falla cerrado).

### 1. Área `user-reservations`

- Etiqueta: «Reservas de usuarios». `effect: "code"`, sin rutas, `supportsAudience: true`.
- Cualquier modo **distinto de «Solo aviso»** la suspende (igual que `event-emails`: para un área
  `code` `READ_ONLY` y `UNAVAILABLE` significan lo mismo, «no se hace»). `NOTICE` solo muestra el
  aviso y **nunca** suspende: sumar un aviso en el futuro no puede frenar reservas por accidente.
- **Qué se frena:** pedir una reserva nueva (web y MCP). **Qué no:** cancelar las propias, ver
  reservas, el calendario, las notificaciones, ni aceptar políticas.
- **Las reservas existentes no se tocan** (decisión del usuario): las pendientes siguen pendientes y
  los admins las aprueban o rechazan como siempre; las aprobadas siguen; las recurrentes siguen
  materializándose (el cron no cambia).

### 2. Audiencia (`MaintenanceWindow.audience`)

- Columna nueva `audience text[] NOT NULL DEFAULT '{}'` (migración). **Vacía = todas las personas**
  (comportamiento actual de toda ventana existente: no cambia nada para ellas).
- Cada elemento es la **clave de un rol** (`Role.key`, estable y legible en `psql`) o el valor
  especial `@none` = «cuentas sin rol». Selección múltiple. Es texto y no un enum, como `areas`: una
  clave de un rol borrado se ignora (como un área que ya no existe).
- **«Usuario» = cuenta sin rol** (decisión del usuario). No se trata de forma especial a un rol con
  cero permisos: para pausarlo, se lo elige en la audiencia.
- **Solo las áreas que lo declaran** (`supportsAudience`) aceptan audiencia. Hoy solo
  `user-reservations`. Una ventana con audiencia no vacía solo puede apuntar a áreas que la
  soporten (validación en el esquema Zod y en el formulario). Motivo: las áreas por **ruta** se
  deciden en el middleware, que no conoce el rol; soportarlo ahí exige meter el rol en el JWT y es
  una extensión futura, no parte de esto (ver «Fuera de alcance»).
- **Superadmin nunca queda afectado** (decisión del usuario, 2026-12-20). Una ventana con
  audiencia —o una de `user-reservations` sin audiencia— **jamás** frena ni oculta nada a una cuenta
  cuyo rol es `isSuperadmin`, aunque la audiencia la nombre o esté vacía. Se aplica en un solo
  lugar de las reglas puras (`isAreaSuspendedFor` / `audienceMatches` reciben `isSuperadmin` y
  devuelven «no aplica» antes de mirar nada más), y lo usan igual el servidor, el aviso y la
  pantalla de reserva. Alcance: **esta** mecánica (áreas con audiencia). La solo lectura global
  `all` (migraciones) sigue frenando a todos, como siempre, porque su fin es proteger la base.
- **El riesgo de «vacío = todos»:** una ventana de `user-reservations` sin audiencia frena a **todos**,
  admins incluidos. Se cubre con (a) el atajo «Pausa de reservas de usuarios» que ya viene con la
  audiencia `@none`, (b) el formulario muestra siempre «Afecta a: …» en lenguaje llano, y (c) el
  panel de mantenimiento nunca se bloquea (ya está exento), así que se puede corregir o terminar.

### 3. Dónde se muestra el aviso

- **Ventana sin audiencia:** igual que hoy (sitio público, panel, `/forms`).
- **Ventana con audiencia:** **no** aparece en la landing ni en las páginas públicas. Aparece
  (a) en las pantallas de ingreso (`/auth/*`), donde todavía no sabemos quién es, para cualquiera
  que la vea, y (b) dentro de `/user` y `/admin` **solo si la persona pertenece a la audiencia**.
  Para eso la sesión expone la **clave de su rol** (`roleKey`, `null` = sin rol) además del nombre
  que ya trae.
- La pantalla de reserva (`/user/spaces/[slug]`) usa `useAreaWriteBlock` con la audiencia: a quien
  pertenece, el formulario/calendario queda deshabilitado con el motivo; a un admin no le cambia
  nada.
- **No se bloquea el ingreso.** Ver «Alternativas descartadas».

### 4. Reversibilidad

- Superadmin → `/admin/maintenance` → **«Finalizar ahora»** (o una fecha de fin al crearla). Es
  instantáneo para el servidor (lee la base, sin caché de 15 s del borde).
- Sin la app: `maintenance_end(id)` / `maintenance_end_all()` desde `psql`. La migración recrea
  `maintenance_start(...)` con un parámetro opcional `audience` (por defecto vacío) para poder
  declarar la pausa también desde ahí.
- Nada se borra: la ventana queda en el historial y cada alta/edición/fin se audita
  (`MaintenanceWindow`), con la audiencia legible (nombres de rol, no claves sueltas).

## Alternativas descartadas

| Alternativa                                                    | Por qué tentaba                                                         | Por qué no                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Audiencia genérica para todas las áreas** (en el middleware) | Máxima flexibilidad: «solo lectura para el rol X».                      | El middleware no conoce el rol; habría que meterlo en el JWT y recalcular la caché del borde. Y mantiene la aplicación **fallando abierto**. Se deja la puerta abierta (ver «Fuera de alcance»).                                                                                                                               |
| **Permiso nuevo `reservations:create`** quitado a `USER`       | Es la forma «correcta» de una regla permanente de quién puede reservar. | `USER` es `isSystem` (no se edita desde `/admin/roles`) y las cuentas sin rol ni tienen fila: pausar y reanudar exigirían migraciones de datos. No es un interruptor.                                                                                                                                                          |
| **Bloquear el ingreso de los usuarios**                        | «Si no pueden reservar, ¿para qué entrar?».                             | Siguen necesitando ver y **cancelar** sus reservas, usar el calendario y las notificaciones; y el reglamento nuevo probablemente llegue como una **política que hay que aceptar** (milestone 19): sin ingreso no podrían aceptarla. Además exigiría un mecanismo tipo ban para un grupo entero, mucho más difícil de revertir. |
| **Rechazar automáticamente las pendientes**                    | Dejar la cola limpia.                                                   | Decisión del usuario: las existentes no se tocan; los admins deciden.                                                                                                                                                                                                                                                          |
| **Aplicar la pausa solo en el borde (middleware)**             | Cero código en la regla de reservas.                                    | Falla abierto: un error al leer las ventanas dejaría reservar. Una regla de negocio tiene que fallar cerrada y vivir donde vive la regla.                                                                                                                                                                                      |

## Implementación (plan)

1. **Migración:** `maintenance_windows.audience text[] NOT NULL DEFAULT '{}'`; recrear
   `maintenance_start(...)` con `audience` opcional (la firma vieja sigue andando). Actualizar
   `prisma/models/maintenance.prisma`.
2. **Catálogo** (`areas.ts`): área `user-reservations`; campo `supportsAudience`; constante
   `AUDIENCE_NO_ROLE = "@none"`. **Reglas puras** (`evaluate.ts`): `audienceMatches(audience,
roleKey)` y `isAreaSuspendedFor(windows, area, roleKey)`; `findWriteBlockForArea` y el aviso
   reciben la audiencia. Todo con tests.
3. **Esquema** (`schemas/maintenance.ts`): `audience: string[]`, y `superRefine`: audiencia no vacía
   ⇒ todas las áreas con `supportsAudience`; cada elemento es `@none` o una clave de rol existente.
4. **Servidor:** `areUserReservationsSuspendedFor(actor)` en `maintenance/server.ts` (lee la base,
   sin caché del borde, falla cerrado); la llama `requestUserReservation()` y tira `DomainError`
   (503, mensaje con el título/motivo de la ventana). `cancelUserReservation()` **no** la llama. El
   conector MCP hereda la regla porque usa la misma función.
5. **Sesión:** `roleKey` en el JWT/`session` (se recalcula en `jwt()` desde la base, como el resto;
   no se confía en `update()` del cliente) y en `UserProvider`/`CurrentUser`.
6. **UI:** selector múltiple de audiencia en el formulario de mantenimiento (solo habilitado si todas
   las áreas elegidas la soportan; «Todas las personas» cuando está vacío; resumen «Afecta a: …»);
   atajo en `presets.ts`; `MaintenanceBanner` y `useAreaWriteBlock` filtran por audiencia y por
   ruta (`/auth/*`, `/user`, `/admin`; nunca páginas públicas) para las ventanas con audiencia;
   la lista del panel muestra la audiencia.
7. **Auditoría:** registrar `audience` en `AUDIT_ENTITIES.MaintenanceWindow` (tipo `set`) y
   humanizar con el nombre del rol (`humanize.ts`); `registry.test.ts` debe seguir verde.
8. **Docs y versión:** actualizar `docs/milestones/milestones-22-maintenance-mode.md` (audiencia y
   área nueva), `CLAUDE.md` §17, `README.md` y `STATUS.md`; versión **1.4.0** (MINOR: algo nuevo
   para usar) con `RELEASES` + `src/assets/changelog/1.4.0.md` en castellano para el público.

## Cómo pausar y reanudar (runbook)

- **Pausar:** `/admin/maintenance` → «Nueva ventana» → atajo «Pausa de reservas de usuarios»
  (modo «Solo lectura», área «Reservas de usuarios», audiencia «Cuentas sin rol»). Editar el título y
  el motivo (qué se está trabajando, hasta cuándo se estima) y guardar. Opcional: fecha de fin.
- **Reanudar:** «Finalizar ahora» en esa ventana. Las reservas se pueden pedir de nuevo al
  instante; nadie tiene que volver a ingresar.
- **Sin la app:** `SELECT maintenance_status();` y `SELECT maintenance_end('<id>');` (o
  `maintenance_end_all()`).

## Fuera de alcance (a propósito)

- **Audiencia para áreas por ruta** (p. ej. «solo lectura global solo para el rol X»): requiere el
  rol en el JWT del middleware y revisar la caché del borde. Cuando se pida, es sumar
  `supportsAudience: true` a esas áreas **después** de resolver eso.
- **Audiencia por persona** (una lista de cuentas): la audiencia es por rol.
- **Avisar por correo** a los usuarios de la pausa o de la reanudación: no se pidió.
- **Bloquear el ingreso:** descartado arriba.

## Verificación (a completar al implementar)

- Tests puros: `audienceMatches`, `isAreaSuspendedFor` (vacía = todos, `@none`, varios roles, rol
  borrado, `NOTICE` nunca suspende, ventana futura/terminada).
- `requestUserReservation()`: cuenta sin rol bloqueada; admin y COMUNICADOR no; cancelar sigue
  andando; mismo mensaje por MCP; falla cerrado si la lectura falla.
- Superadmin: con audiencia vacía, con `@none` y nombrándolo explícitamente, `requestUserReservation()`
  y el aviso no lo afectan.
- Banner: oculto en la landing con una ventana con audiencia; visible en `/auth/signin`; visible en
  `/user` solo para la audiencia.
- Migración aplicada sobre una base con ventanas viejas (audiencia vacía = comportamiento anterior).
- Manual: crear la pausa, probar con una cuenta sin rol y con un admin, finalizarla y reservar.

## Qué se hizo y en qué difiere del plan

Implementado tal como se acordó, con estas diferencias respecto del plan de arriba:

- **No hizo falta tocar el JWT/`session`.** El plan decía que la sesión expondría `roleKey`. Los
  layouts de `/user` y `/admin` ya resuelven al usuario desde la base (`getPermissionSetForUser`) y
  lo pasan a `UserProvider`: alcanzó con sumar `roleKey` a `CurrentUser`. Menos superficie, y nada
  que pueda quedar viejo en una cookie. El aviso en `/auth/*` (anónimo) no necesita saber quién es.
- **El ingreso (`placement="auth"`) muestra solo las ventanas «de miembros»**, no todas: las
  comunes ya se avisan ahí con el aviso del formulario que apagan (`AreaMaintenanceNotice`), y
  mostrarlas dos veces cambiaba lo que ya había.
- **«Ventana de miembros»** (`isMemberOnlyWindow`): con audiencia, **o** que solo toca áreas que la
  admiten (una pausa sin audiencia también se esconde de la landing).
- **Superadmin** resuelto en una sola función pura (`audienceApplies`), por área
  (`windowHitsArea`): las áreas con audiencia nunca lo afectan; la solo lectura global sigue
  frenando a todos.
- **Falla cerrado, de verdad:** `getUserReservationsBlock()` usa `getMaintenanceSnapshot()` (sin la
  caché de 5 s de `getMaintenanceSnapshotCached()`, que además traga errores) y lanza si no puede
  leer; `requestUserReservation()` responde 503 con el título de la ventana. Test en
  `user-actions.test.ts`.
- **Roles inexistentes:** el esquema solo mira la forma de la audiencia; las rutas
  (`POST`/`PUT /api/admin/maintenance`) comprueban contra `listRoles()` que cada rol exista
  (`audienceRoleError`) → 400. Los superadmin no aparecen como opción.
- **SQL de emergencia:** `maintenance_status()` y `maintenance_start()` se recrean (cambian la firma;
  `CREATE OR REPLACE` habría dejado una sobrecarga ambigua). `maintenance_start` rechaza una
  audiencia con áreas que no sean `user-reservations`. Probado contra un Postgres 17 descartable
  con todas las migraciones: la llamada de 4 argumentos de antes sigue andando.
- **Calendario de reserva:** `WeekCalendar` recibe `bookingPausedMessage`; con él no abre el
  formulario (ni arrastrando, ni tocando, ni por teclado) y `CalendarTemplateClient` muestra el
  texto corto en el encabezado de la tarjeta. **El motivo completo no se repite ahí**: ya lo muestra
  el aviso de arriba de la página (`MaintenanceBanner placement="management"`); una primera versión
  lo dibujaba también dentro de la tarjeta y salía dos veces (corregido 2026-12-21). Solo se le
  ofrece a quien pertenece a la audiencia.
- **Auditoría:** `audience` se guarda con nombres legibles (rol, «Cuentas sin rol (usuarios)»), no
  con claves ni `@none` (`SNAPSHOTS.MaintenanceWindow`).

## Verificación (hecha)

- Tests: reglas puras (`evaluate.test.ts`: audiencia, superadmin, modos, estados, dónde se muestra),
  esquema y atajos (`schemas/maintenance.test.ts`), `requestUserReservation` con la pausa
  (`reservations/user-actions.test.ts`: 503, orden, quién pregunta, falla cerrado), auditoría.
  Suite completa, `tsc` y `eslint` sin errores.
- Migración y funciones SQL contra un Postgres 17 descartable (con y sin audiencia, y el rechazo de
  una audiencia en un área que no la admite).
- **No verificado a mano en el navegador** (calendario deshabilitado, banner en `/auth/signin`, el
  selector de audiencia): conviene recorrerlo una vez con una cuenta sin rol, un admin y un
  superadmin antes de activar la pausa. Las cuentas del seed (`u1…u30`) no tienen rol (desde
  2026-12-21; una base ya sembrada se corrige volviendo a correr `npm run db:seed`).
