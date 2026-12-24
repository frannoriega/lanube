// Capturas del manual: las genera desde la app real, con los datos de `demo-data.mjs`.
//
// Uso:  MANUAL_BASE=http://localhost:3200 node scripts/manual/shots.mjs [filtro]
//   - [filtro]: substring opcional del id de la captura (p. ej. "gestion-").
// Salida: `public/manual/img/<id>.png` (se versionan: el manual las muestra tal cual).
//
// Cada captura declara quién mira (`as`), a dónde va (`url`), qué hacer antes (`setup`), qué
// **marcar** con círculos numerados (`marks`) y, si hace falta, un recorte (`crop`). Los números
// de las marcas son los de la lista que acompaña a la imagen en el texto del manual: si movés
// una marca, revisá esa lista.
//
// Cuando la pantalla cambia (un botón se renombra, una sección se mueve) esta es la única parte
// que hay que tocar para que las imágenes del manual vuelvan a ser verdad.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PERSONAS, ADMIN_PERSONAS, PASSWORD } from "./personas.mjs";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const require = createRequire(path.join(REPO, "package.json"));
const { chromium } = require("playwright");

const BASE = process.env.MANUAL_BASE ?? "http://localhost:3200";
const MAIL = process.env.MANUAL_MAIL ?? "http://localhost:8026";
const OUT = path.join(REPO, "public/manual/img");
// Capturas de pantallas de gestión que solo cita una página restringida: NO van a `public/` (la
// carpeta es pública) sino a una carpeta que sirve una ruta con control de permisos. Las que cita
// también la guía de reservas (pública, con PDF) se quedan en `public/`.
const OUT_PRIVATE = path.join(REPO, "src/assets/manual/private/img");
const PRIVATE_SHOTS = new Set([
  "gestion-calendario-actividades",
  "gestion-cambios-de-datos",
  "gestion-checkin",
  "gestion-dias-cerrados",
  "gestion-evento-nuevo",
  "gestion-eventos-lista",
  "gestion-formularios",
  "gestion-noticias",
  "gestion-participantes",
  "gestion-reportes",
  "gestion-usuarios",
]);
const outFile = (id) =>
  path.join(PRIVATE_SHOTS.has(id) ? OUT_PRIVATE : OUT, `${id}.png`);
const FILTER = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(OUT_PRIVATE, { recursive: true });

const EMAILS = Object.fromEntries(
  [...PERSONAS, ...ADMIN_PERSONAS].map((p) => [p.key, p.email]),
);

const browser = await chromium.launch();
const states = new Map();
async function stateFor(who) {
  if (states.has(who)) return states.get(who);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/auth/signin`);
  await page.locator('input[name="email"]').first().fill(EMAILS[who]);
  await page.locator('input[name="password"]').first().fill(PASSWORD);
  await page.locator('input[name="password"]').first().press("Enter");
  await page.waitForURL(/\/(user|admin)\//, { timeout: 60000 });
  const state = await ctx.storageState();
  await ctx.close();
  states.set(who, state);
  return state;
}

const COLOR = "#e11d48"; // rojo de las marcas: contrasta con el azul de la app y se ve impreso

/**
 * Dibuja las marcas (recuadro + círculo numerado) sobre la página. Cada marca es
 * `{ loc, n, pad?, at? }`: `loc` un Locator (o `{x,y,w,h}` en píxeles de la ventana), `n` el
 * número, `pad` el margen del recuadro, `at` la esquina del número (`tl` por defecto, `tr`, `bl`,
 * `br`, `l`, `r`).
 */
async function drawMarks(page, marks) {
  const boxes = [];
  for (const m of marks) {
    const box = m.loc.boundingBox ? await m.loc.first().boundingBox() : m.loc;
    if (!box) throw new Error(`Marca ${m.n}: no encuentro el elemento`);
    boxes.push({
      n: m.n,
      pad: m.pad,
      at: m.at,
      box: {
        x: box.x,
        y: box.y,
        w: box.width ?? box.w,
        h: box.height ?? box.h,
      },
    });
  }
  await page.evaluate(
    ({ boxes, COLOR }) => {
      for (const m of boxes) {
        const pad = m.pad ?? 4;
        const r = document.createElement("div");
        Object.assign(r.style, {
          position: "fixed",
          left: `${m.box.x - pad}px`,
          top: `${m.box.y - pad}px`,
          width: `${m.box.w + pad * 2}px`,
          height: `${m.box.h + pad * 2}px`,
          border: `3px solid ${COLOR}`,
          borderRadius: "8px",
          zIndex: "2147483646",
          pointerEvents: "none",
          boxSizing: "border-box",
        });
        document.body.appendChild(r);
        const d = 28;
        const at = m.at ?? "tl";
        const left =
          at.includes("r") && at !== "l"
            ? m.box.x + m.box.w + pad - d / 2
            : at === "l"
              ? m.box.x - pad - d - 4
              : m.box.x - pad - d / 2;
        const top = at.includes("b")
          ? m.box.y + m.box.h + pad - d / 2
          : m.box.y - pad - d / 2;
        const c = document.createElement("div");
        c.textContent = String(m.n);
        Object.assign(c.style, {
          position: "fixed",
          left: `${left}px`,
          top: `${top}px`,
          width: `${d}px`,
          height: `${d}px`,
          borderRadius: "50%",
          background: COLOR,
          color: "#fff",
          font: "700 16px/28px system-ui, sans-serif",
          textAlign: "center",
          zIndex: "2147483647",
          pointerEvents: "none",
          boxShadow: "0 1px 4px rgba(0,0,0,.35)",
        });
        document.body.appendChild(c);
      }
    },
    { boxes, COLOR },
  );
}

/** Rectángulo `{x,y,w,h}` de un Locator o de un rectángulo ya calculado. */
async function boxOf(x) {
  if (x.boundingBox) {
    const b = await x.first().boundingBox();
    if (!b) throw new Error("No encuentro el elemento para medirlo");
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  }
  return x;
}
/** Rectángulo que contiene a todos los dados (Locators o rectángulos). */
async function union(...items) {
  const bs = await Promise.all(items.map(boxOf));
  const x = Math.min(...bs.map((b) => b.x));
  const y = Math.min(...bs.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...bs.map((b) => b.x + b.w)) - x,
    h: Math.max(...bs.map((b) => b.y + b.h)) - y,
  };
}
/**
 * La «tarjeta» (borde redondeado, ancha) que contiene a `loc`: sirve para recortar una sección
 * entera de una pantalla larga sin depender de clases de CSS.
 */
async function card(loc) {
  const r = await loc.first().evaluate((el) => {
    for (let a = el; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const b = a.getBoundingClientRect();
      if (
        parseFloat(cs.borderTopWidth) > 0 &&
        parseFloat(cs.borderTopLeftRadius) >= 10 &&
        b.width > 800
      )
        return { x: b.x, y: b.y, w: b.width, h: b.height };
    }
    return null;
  });
  if (!r) throw new Error("No encuentro la tarjeta que contiene al elemento");
  return r;
}

/** @type {Array<{id:string, as:string|null, url:string, vp?:{width:number,height:number}, setup?:(p:any)=>Promise<void>, marks?:(p:any)=>Promise<any[]>, crop?:(p:any)=>Promise<any>}>} */
const SHOTS = [
  // ───────────────────────── Documento 1 · lo que ve quien pide ─────────────────────────
  {
    id: "reservas-calendario-libre-ocupado",
    as: "valentina",
    url: "/user/spaces/meeting-room",
    marks: async (p) => [
      // El bloque rayado del martes 10:00–12:00, medido por geometría (columna de «Reservar» + rótulos de hora).
      {
        n: 1,
        loc: await (async () => {
          const b = await boxOf(
            p.getByRole("button", { name: "Reservar" }).nth(1),
          );
          const a = await boxOf(p.getByText("10:00", { exact: true }).first());
          const z = await boxOf(p.getByText("12:00", { exact: true }).first());
          return { x: b.x - 12, w: b.w + 24, y: a.y + a.h / 2, h: z.y - a.y };
        })(),
        pad: 0,
        at: "tr",
      },
      {
        n: 2,
        loc: p.getByRole("button", { name: "Reservar" }).nth(2),
        at: "tr",
      },
      {
        n: 3,
        loc: await union(
          p.getByText("Tu reserva", { exact: true }),
          p.getByText("No disponible", { exact: true }),
        ),
        at: "bl",
      },
    ],
  },
  {
    id: "reservas-formulario",
    as: "valentina",
    url: "/user/spaces/meeting-room",
    setup: async (p) => {
      await p.getByRole("button", { name: "Reservar" }).nth(2).click();
      await p
        .getByPlaceholder("Agregá un título")
        .fill("Reunión con cliente nuevo");
      await p
        .getByPlaceholder(/Agregá una descripción/)
        .fill("Presentamos la propuesta de obra a una familia.");
      await p.getByRole("combobox").nth(0).click();
      await p.getByRole("option", { name: "11:00" }).click();
      await p.getByRole("combobox").nth(1).click();
      await p.getByRole("option", { name: "12:30" }).click();
    },
    crop: async (p) => p.getByRole("dialog"),
    marks: async (p) => [
      { n: 1, loc: p.getByPlaceholder("Agregá un título") },
      {
        n: 2,
        loc: p.getByRole("combobox").nth(0).locator("xpath=ancestor::div[2]"),
        at: "bl",
      },
      { n: 3, loc: p.getByRole("button", { name: "Crear reserva" }), at: "tr" },
    ],
  },
  {
    id: "reservas-mis-reservas",
    as: "lucia",
    url: "/user/dashboard",
    crop: async (p) => [
      p.getByRole("heading", { name: "Reservas", exact: true }),
      p
        .getByText("Llamada con proveedores")
        .locator("xpath=ancestor::*[self::li or self::div][3]"),
    ],
    marks: async (p) => [
      { n: 1, loc: p.getByText("Aprobada", { exact: true }).first(), at: "tr" },
      {
        n: 2,
        loc: p.getByText("Pendiente", { exact: true }).first(),
        at: "tr",
      },
    ],
  },
  {
    id: "reservas-calendario-propio",
    as: "lucia",
    url: "/user/spaces/meeting-room",
    marks: async (p) => [
      {
        n: 1,
        loc: p
          .getByText("Reunión de equipo de diseño")
          .first()
          .locator("xpath=ancestor::*[self::div or self::button][1]"),
        at: "tr",
      },
      {
        n: 2,
        loc: p
          .getByText("Llamada con proveedores")
          .first()
          .locator("xpath=ancestor::*[self::div or self::button][1]"),
        at: "tr",
      },
    ],
  },
  {
    id: "reservas-cancelar",
    as: "lucia",
    url: "/user/spaces/meeting-room",
    setup: async (p) => {
      await p.getByText("Llamada con proveedores").first().click();
      await p.getByRole("button", { name: "Cancelar reserva" }).click();
      await p.waitForTimeout(400);
    },
    crop: async (p) => [
      p
        .getByText("Llamada con proveedores")
        .first()
        .locator("xpath=ancestor::*[self::div or self::button][1]"),
      p.getByRole("button", { name: "Sí, cancelar" }),
    ],
    marks: async (p) => [
      { n: 1, loc: p.getByText("¿Cancelar esta reserva?"), at: "l" },
      { n: 2, loc: p.getByRole("button", { name: "Sí, cancelar" }), at: "tr" },
    ],
  },
  {
    id: "reservas-campana-aviso",
    as: "joaquin",
    url: "/user/dashboard",
    setup: async (p) => {
      await p.locator("button:has(svg.lucide-bell)").first().click();
      await p.waitForTimeout(800);
    },
    marks: async (p) => [
      { n: 1, loc: p.locator("button:has(svg.lucide-bell)").first(), at: "bl" },
      {
        n: 2,
        loc: p
          .getByText("Reserva rechazada", { exact: true })
          .locator("xpath=ancestor::*[self::li or self::div][1]"),
        at: "tl",
      },
    ],
  },
  // ───────────────────────── Documento 1 · lo que ve gestión ─────────────────────────
  {
    id: "gestion-panel-pendientes",
    as: "ana",
    url: "/admin/dashboard",
    marks: async (p) => [
      {
        n: 1,
        loc: p
          .getByText("Reservas Pendientes")
          .locator("xpath=ancestor::div[contains(@class,'rounded')][1]"),
        at: "tr",
      },
      { n: 2, loc: p.getByRole("button", { name: /Pendientes/ }), at: "tr" },
    ],
  },
  {
    id: "gestion-linea-de-tiempo",
    as: "ana",
    url: "/admin/dashboard",
    setup: async (p) => {
      await p.getByText("Sala de reuniones").first().scrollIntoViewIfNeeded();
    },
    crop: async (p) =>
      card(
        p
          .getByRole("heading", { name: "Sala de reuniones" })
          .or(p.getByText("Sala de reuniones", { exact: true }))
          .first(),
      ),
    marks: async (p) => [
      { n: 1, loc: p.getByText("Se pisan").first(), at: "tr" },
      {
        n: 2,
        loc: p
          .locator('[class*="border-dashed"]', { hasText: "Entrevistas" })
          .first(),
        pad: 2,
        at: "bl",
      },
      {
        n: 3,
        loc: p
          .locator('[class*="border-dashed"]', { hasText: "Capacitación" })
          .first(),
        pad: 2,
        at: "tr",
      },
    ],
  },
  {
    id: "gestion-detalle-pedido",
    as: "ana",
    url: "/admin/dashboard",
    setup: async (p) => {
      await p.getByText("Sala de reuniones").first().scrollIntoViewIfNeeded();
      await p
        .locator('[class*="border-dashed"]', { hasText: "Entrevistas" })
        .first()
        .click();
      await p.waitForTimeout(700);
    },
    crop: async (p) => [
      await card(p.getByText("Sala de reuniones", { exact: true }).first()),
      p.getByRole("dialog"),
    ],
    marks: async (p) => [
      { n: 1, loc: p.getByText("Martín Gómez").last(), at: "l" },
      {
        n: 2,
        loc: p
          .getByText("Se superpone con 1 reserva")
          .locator("xpath=ancestor::div[1]"),
        at: "l",
      },
      {
        n: 3,
        loc: p.getByRole("button", { name: "Aprobar" }).first(),
        at: "bl",
      },
      {
        n: 4,
        loc: p.getByRole("button", { name: "Rechazar" }).first(),
        at: "br",
      },
    ],
  },
  {
    id: "gestion-conflicto-aprobar",
    as: "ana",
    url: "/admin/dashboard",
    setup: async (p) => {
      await p.getByText("Sala de reuniones").first().scrollIntoViewIfNeeded();
      await p
        .locator('[class*="border-dashed"]', { hasText: "Entrevistas" })
        .first()
        .click();
      await p.getByRole("button", { name: "Aprobar" }).first().click();
      await p.getByRole("dialog").waitFor();
      await p.waitForTimeout(500);
    },
    crop: async (p) => p.getByRole("dialog"),
    marks: async (p) => [
      {
        n: 1,
        loc: p.getByText("Esta reserva pendiente se rechazará").first(),
        at: "l",
      },
      {
        n: 2,
        loc: p.getByRole("button", { name: /Aprobar y rechazar/ }),
        at: "tr",
      },
      { n: 3, loc: p.getByRole("button", { name: "Cancelar" }), at: "tl" },
    ],
  },
  {
    id: "gestion-rechazar-motivo",
    as: "ana",
    url: "/admin/dashboard",
    setup: async (p) => {
      await p.getByText("Sala de reuniones").first().scrollIntoViewIfNeeded();
      await p
        .locator('[class*="border-dashed"]', { hasText: "Capacitación" })
        .first()
        .click();
      await p.getByRole("button", { name: "Rechazar" }).first().click();
      await p
        .getByPlaceholder("Motivo del rechazo")
        .fill(
          "Ese horario ya se asignó a otra actividad. Podés pedir el miércoles por la tarde.",
        );
      await p.waitForTimeout(400);
    },
    crop: async (p) => [
      await card(p.getByText("Sala de reuniones", { exact: true }).first()),
      p.getByRole("dialog"),
    ],
    marks: async (p) => [
      { n: 1, loc: p.getByPlaceholder("Motivo del rechazo"), at: "l" },
      {
        n: 2,
        loc: p.getByRole("button", { name: "Confirmar rechazo" }),
        at: "tr",
      },
    ],
  },
  {
    id: "gestion-lista-reservas",
    as: "ana",
    url: "/admin/reservations",
    setup: async (p) => {
      await p.getByText("Martes 22 de diciembre").first().click();
      await p.waitForTimeout(800);
    },
  },
  {
    id: "gestion-auditoria",
    as: "super",
    url: "/admin/audit",
  },
  {
    id: "correo-reserva-aprobada",
    as: null,
    url: "mail:Reserva aprobada",
  },
  {
    id: "correo-reserva-rechazada",
    as: null,
    url: "mail:Reserva rechazada",
  },
  // ───────────────────────── Manual completo ─────────────────────────
  {
    id: "empezar-ingresar",
    vp: { width: 1100, height: 760 },
    url: "/auth/signin",
    marks: async (p) => [
      { n: 1, loc: p.locator('input[name="email"]').first(), at: "l" },
      { n: 2, loc: p.getByRole("button", { name: "Iniciar Sesión" }), at: "r" },
      { n: 3, loc: p.getByText("Olvidé mi contraseña"), at: "r" },
      { n: 4, loc: p.getByText("Crear una cuenta"), at: "r" },
    ],
  },
  {
    id: "usuarios-eventos-lista",
    as: "valentina",
    url: "/user/events",
    marks: async (p) => [
      {
        n: 1,
        loc: p.getByText("Mis eventos", { exact: true }).first(),
        at: "l",
      },
      {
        n: 2,
        loc: p.getByText("Eventos disponibles", { exact: true }),
        at: "l",
      },
      { n: 3, loc: p.getByText("Inscripción abierta").first(), at: "tr" },
    ],
  },
  {
    id: "usuarios-formulario-inscripcion",
    vp: { width: 1440, height: 1000 },
    url: "/forms/marketing-digital",
    setup: async (p) => {
      await p.getByText("Tus datos").scrollIntoViewIfNeeded();
    },
    marks: async (p) => [
      { n: 1, loc: p.getByText("Cupos disponibles"), at: "l" },
      { n: 2, loc: p.getByRole("button", { name: "Inscribirme" }), at: "tr" },
    ],
  },
  {
    id: "usuarios-configuracion-identidad",
    as: "tomas",
    url: "/user/settings/identity",
    marks: async (p) => [
      {
        n: 1,
        loc: p.getByRole("button", { name: "Solicitar cambio" }).first(),
        at: "l",
      },
    ],
  },
  {
    id: "usuarios-configuracion-seguridad",
    as: "valentina",
    // Alta: «Generar códigos» queda abajo y con 900 px de ventana la marca 2 no se dibujaba.
    vp: { width: 1440, height: 1500 },
    url: "/user/settings/security",
    marks: async (p) => [
      {
        n: 1,
        loc: p.getByRole("button", { name: "Agregar passkey" }),
        at: "l",
      },
      {
        n: 2,
        loc: p.getByRole("button", { name: "Generar códigos" }),
        at: "l",
      },
    ],
  },
  {
    id: "usuarios-calendario-actividades",
    as: "lucia",
    url: "/user/calendar",
    marks: async () => [],
  },
  {
    id: "gestion-calendario-actividades",
    as: "ana",
    url: "/admin/calendar",
    // La semana siguiente: es donde está el escenario de demostración (reservas y el choque del martes).
    setup: async (p) => {
      await p.locator("button:has(svg.lucide-chevron-right)").first().click();
      await p.waitForLoadState("networkidle");
      await p.waitForTimeout(800);
    },
    marks: async (p) => [
      { n: 1, loc: p.getByText("Semana", { exact: true }).first(), at: "tr" },
      { n: 2, loc: p.getByText("Todos los espacios").first(), at: "tr" },
    ],
  },
  {
    id: "gestion-dias-cerrados",
    as: "ana",
    url: "/admin/closed-days",
    marks: async (p) => [
      { n: 1, loc: p.getByText("Nuevo día cerrado").first(), at: "bl" },
      { n: 2, loc: p.getByText("Sincronizar feriados").first(), at: "bl" },
    ],
  },
  {
    id: "gestion-eventos-lista",
    as: "ana",
    url: "/admin/events",
    marks: async (p) => [
      { n: 1, loc: p.getByRole("link", { name: "Nuevo evento" }), at: "bl" },
      { n: 2, loc: p.getByText("Inscriptos").first(), at: "tl" },
    ],
  },
  {
    id: "gestion-evento-nuevo",
    as: "ana",
    url: "/admin/events/new",
    marks: async () => [],
  },
  {
    id: "gestion-participantes",
    as: "ana",
    url: "/admin/events",
    setup: async (p) => {
      await p.getByRole("link", { name: "Inscriptos" }).nth(1).click();
      await p.waitForURL(/participants/);
      await p.waitForLoadState("networkidle");
      // Se marcan las dos filas **pendientes** (la 2.ª y la 5.ª; la 0 es la casilla del encabezado).
      await p
        .locator("input[type=checkbox]")
        .nth(2)
        .check()
        .catch(() => {});
      await p
        .locator("input[type=checkbox]")
        .nth(5)
        .check()
        .catch(() => {});
    },
    marks: async (p) => [
      { n: 1, loc: p.getByText("Pendiente").first(), at: "tl" },
    ],
  },
  {
    id: "gestion-checkin",
    as: "ana",
    url: "/admin/events",
    setup: async (p) => {
      await p
        .locator(
          'a[href^="/admin/events/"][href$="/checkin"]:not([href="/admin/events/checkin"])',
        )
        .first()
        .click();
      await p.waitForURL(/checkin/);
      await p.waitForLoadState("networkidle");
    },
    marks: async (p) => [
      { n: 1, loc: p.getByText(/Ingresaron \d+ de/), at: "tr" },
      { n: 2, loc: p.getByText("Registrar ingreso").first(), at: "l" },
      { n: 3, loc: p.getByText(/Dejar pasar/).first(), at: "l" },
      { n: 4, loc: p.getByText("Registrar sin inscripción").first(), at: "bl" },
    ],
  },
  {
    id: "gestion-formularios",
    as: "ana",
    url: "/admin/forms",
    marks: async () => [],
  },
  {
    id: "gestion-noticias",
    as: "ana",
    url: "/admin/news",
    marks: async (p) => [
      { n: 1, loc: p.getByRole("link", { name: "Nueva nota" }), at: "bl" },
      { n: 2, loc: p.getByText("Borrador").first(), at: "tr" },
    ],
  },
  {
    id: "gestion-usuarios",
    as: "ana",
    url: "/admin/users",
    marks: async () => [],
  },
  {
    id: "gestion-cambios-de-datos",
    as: "ana",
    url: "/admin/profile-requests",
    marks: async (p) => [
      { n: 1, loc: p.getByText("Revisar", { exact: true }).first(), at: "l" },
    ],
  },
  {
    id: "gestion-reportes",
    as: "ana",
    url: "/admin/reports",
    marks: async (p) => [
      { n: 1, loc: p.getByText("Mes anterior").first(), at: "tl" },
      { n: 2, loc: p.getByText("Elegir qué exportar").first(), at: "bl" },
    ],
  },
  {
    id: "cuenta-calendario",
    as: "lucia",
    url: "/user/settings/calendar",
    // Las suscripciones vienen apagadas: se activan para mostrar los enlaces.
    setup: async (p) => {
      await p.getByRole("button", { name: "Activar suscripciones" }).click();
      await p.getByRole("button", { name: "Copiar" }).first().waitFor();
      await p.addStyleTag({
        content: "[data-sonner-toaster]{display:none!important}",
      });
    },
    marks: async (p) => [
      { n: 1, loc: p.getByRole("button", { name: "Copiar" }).first(), at: "l" },
    ],
  },
  {
    id: "cuenta-datos",
    as: "valentina",
    url: "/user/settings/account",
    marks: async () => [],
  },
];

for (const shot of SHOTS) {
  if (FILTER && !shot.id.includes(FILTER)) continue;
  const vp = shot.vp ?? { width: 1440, height: 900 };
  const ctx = await browser.newContext({
    viewport: vp,
    storageState: shot.as ? await stateFor(shot.as) : undefined,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
  });
  const page = await ctx.newPage();
  try {
    if (shot.url.startsWith("mail:")) {
      // Un correo real del escenario, tal como lo recibe la persona (Mailpit local).
      const subject = shot.url.slice(5);
      const list = await (
        await fetch(
          `${MAIL}/api/v1/search?query=${encodeURIComponent(`subject:"${subject}"`)}`,
        )
      ).json();
      const id = list.messages?.[0]?.ID;
      if (!id) throw new Error(`No hay correo "${subject}" en Mailpit`);
      const html = await (await fetch(`${MAIL}/view/${id}.html`)).text();
      await page.setViewportSize({ width: 720, height: 420 });
      await page.setContent(
        `<body style="margin:0;background:#f3f4f6;padding:24px">${html}</body>`,
      );
      await page.screenshot({
        path: outFile(shot.id),
        fullPage: true,
      });
      console.log("✓", shot.id);
      await ctx.close();
      continue;
    }
    await page.goto(BASE + shot.url, { waitUntil: "networkidle" });
    await page.addStyleTag({
      content: "nextjs-portal{display:none!important}",
    });
    await page.evaluate(() => document.fonts.ready);
    if (shot.setup) await shot.setup(page);
    const marks = shot.marks ? await shot.marks(page) : [];
    if (marks.length) await drawMarks(page, marks);
    const opts = { path: outFile(shot.id) };
    if (shot.crop) {
      const c = await shot.crop(page);
      const box = Array.isArray(c) ? await union(...c) : await boxOf(c);
      const pad = 12;
      const x = Math.max(0, box.x - pad);
      const y = Math.max(0, box.y - pad);
      opts.clip = {
        x,
        y,
        width: Math.min(vp.width - x, box.w + pad * 2),
        height: Math.min(vp.height - y, box.h + pad * 2),
      };
    }
    await page.screenshot(opts);
    console.log("✓", shot.id);
  } catch (e) {
    console.error("✗", shot.id, "—", e.message.split("\n")[0]);
  }
  await ctx.close();
}
await browser.close();
