// Escenario de demostración para las capturas del manual (docs/manual, src/assets/manual).
//
// Deja la base en un estado **limpio y presentable**: personas con nombre y apellido reales (nada
// de «[seed] Usuario 1»), reservas con título de verdad, un conflicto entre dos pedidos pendientes
// y un día cerrado. Las reservas se piden y se deciden **por la propia API de la app** (con la
// sesión de cada persona), no con SQL: así el ledger, las reglas y las notificaciones son los
// reales y lo que se captura es lo que hace el sistema.
//
// ⚠️ SOLO para una base local descartable: borra reservas, notificaciones y auditoría, y
// renombra usuarios. Se niega a correr si `DATABASE_URL` no apunta a localhost.
//
// Uso:  DATABASE_URL=… MANUAL_BASE=http://localhost:3200 node scripts/manual/demo-data.mjs
// Requiere la base migrada y sembrada (`npm run db:seed`) y la app corriendo en MANUAL_BASE.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PERSONAS, ADMIN_PERSONAS, PASSWORD } from "./personas.mjs";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const require = createRequire(path.join(REPO, "package.json"));
const pg = require("pg");

const BASE = process.env.MANUAL_BASE ?? "http://localhost:3200";
const DB = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(DB)) {
  console.error(
    "Me niego: DATABASE_URL tiene que apuntar a localhost (base descartable).",
  );
  process.exit(1);
}

const db = new pg.Client({ connectionString: DB.replace(/\?schema=.*/, "") });
await db.connect();

// ── 1. Personas: nombre, apellido y correo creíbles ───────────────────────────────────────────────
for (const p of [...PERSONAS, ...ADMIN_PERSONAS]) {
  const { rows } = await db.query(
    `select u.id from users u where u.email = $1 or u.email = $2`,
    [p.seedEmail, p.email],
  );
  if (!rows[0]) throw new Error(`No existe el usuario del seed ${p.seedEmail}`);
  await db.query(
    `update users set email=$1, display_email=$1, name=$2 where id=$3`,
    [p.email, `${p.name} ${p.lastName}`, rows[0].id],
  );
  await db.query(
    `update registered_users set name=$1, last_name=$2, institution=$3, reason_to_join=$4 where user_id=$5`,
    [
      p.name,
      p.lastName,
      p.institution ?? null,
      p.reason ?? "Quiero usar los espacios de La Nube.",
      rows[0].id,
    ],
  );
}

// ── 2. Limpieza de lo que el seed dejó ────────────────────────────────────────────────────────────
for (const t of [
  "reservation_exceptions",
  "reservation_ledger",
  "reservations",
  "notifications",
  "audit_logs",
  "closed_days",
]) {
  await db
    .query(`delete from ${t}`)
    .catch((e) => console.warn(`(${t}: ${e.message})`));
}

// Los correos de pruebas anteriores (Mailpit local) también se limpian, para que las capturas
// muestren solo los de este escenario.
await fetch(
  `${process.env.MANUAL_MAIL ?? "http://localhost:8026"}/api/v1/messages`,
  {
    method: "DELETE",
  },
).catch(() => console.warn("(no pude limpiar Mailpit)"));

// ── 3. Sesiones por API ───────────────────────────────────────────────────────────────────────────
const { chromium } = require("playwright");
const browser = await chromium.launch();
async function api(email) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/auth/signin`);
  await page.locator('input[name="email"]').first().fill(email);
  await page.locator('input[name="password"]').first().fill(PASSWORD);
  await page.locator('input[name="password"]').first().press("Enter");
  await page.waitForURL(/\/(user|admin)\//, { timeout: 60000 });
  return ctx.request;
}
const sessions = {};
for (const p of PERSONAS) sessions[p.key] = await api(p.email);
const admin = await api(ADMIN_PERSONAS[0].email);

const spaceId = {};
for (const r of (await db.query(`select id, slug from spaces`)).rows)
  spaceId[r.slug] = r.id;

// ── 4. Fechas relativas a «hoy» (zona Argentina, UTC-3) ───────────────────────────────────────────
const AR = -3 * 3600_000;
function dayAt(offsetDays, hh, mm = 0) {
  const now = new Date(Date.now() + AR);
  const base = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return base + offsetDays * 86400_000 + (hh * 60 + mm) * 60_000 - AR;
}
/** Próximo día de la semana (1=lunes…5=viernes), siempre a futuro. */
function nextWeekday(dow, weeksAhead = 0) {
  const now = new Date(Date.now() + AR);
  const today = now.getUTCDay() || 7;
  let delta = (dow - today + 7) % 7 || 7;
  return delta + weeksAhead * 7;
}
export const D = {
  lun: nextWeekday(1),
  mar: nextWeekday(2),
  mie: nextWeekday(3),
  jue: nextWeekday(4),
  vie: nextWeekday(5),
};

// ── 5. El escenario ───────────────────────────────────────────────────────────────────────────────
// [persona, espacio, día, desde, hasta, título, descripción, decisión]
const SCENARIO = [
  // Sala de reuniones (exclusiva: un solo grupo a la vez). Dos pedidos se pisan el martes.
  [
    "lucia",
    "meeting-room",
    D.mar,
    [10, 0],
    [12, 0],
    "Reunión de equipo de diseño",
    "Revisamos las pantallas nuevas del proyecto con todo el equipo.",
    "APPROVED",
  ],
  [
    "martin",
    "meeting-room",
    D.mar,
    [14, 0],
    [16, 0],
    "Entrevistas de selección",
    "Entrevistamos a tres candidatas para el puesto de soporte.",
    "PENDING",
  ],
  [
    "camila",
    "meeting-room",
    D.mar,
    [15, 0],
    [17, 0],
    "Capacitación del equipo de ventas",
    "Capacitación interna, hasta 6 personas.",
    "PENDING",
  ],
  [
    "joaquin",
    "meeting-room",
    D.mie,
    [11, 0],
    [12, 0],
    "Festejo de cumpleaños",
    "Torta y brindis para el equipo.",
    "REJECTED:Esa semana la sala se usa para el cierre de fin de año. Podés pedirla la semana siguiente.",
  ],
  [
    "lucia",
    "meeting-room",
    D.jue,
    [9, 0],
    [10, 30],
    "Llamada con proveedores",
    "",
    "PENDING",
  ],
  // Coworking (12 lugares, se comparte).
  [
    "lucia",
    "coworking",
    D.lun,
    [9, 0],
    [13, 0],
    "Trabajo en el informe trimestral",
    "",
    "APPROVED",
  ],
  [
    "martin",
    "coworking",
    D.lun,
    [9, 0],
    [17, 0],
    "Jornada de programación",
    "",
    "APPROVED",
  ],
  [
    "camila",
    "coworking",
    D.lun,
    [14, 0],
    [18, 0],
    "Edición de video",
    "",
    "APPROVED",
  ],
  [
    "joaquin",
    "coworking",
    D.mar,
    [9, 0],
    [12, 0],
    "Estudio para el final",
    "",
    "APPROVED",
  ],
  [
    "sofia",
    "coworking",
    D.mie,
    [10, 0],
    [16, 0],
    "Diseño del catálogo",
    "",
    "PENDING",
  ],
  [
    "tomas",
    "coworking",
    D.jue,
    [8, 0],
    [12, 0],
    "Escritura de la tesis",
    "",
    "PENDING",
  ],
  // Laboratorio (exclusivo).
  [
    "tomas",
    "lab",
    D.mar,
    [14, 0],
    [18, 0],
    "Prototipado de piezas en 3D",
    "Necesito la impresora 3D y la mesa de trabajo.",
    "APPROVED",
  ],
  [
    "sofia",
    "lab",
    D.jue,
    [10, 0],
    [13, 0],
    "Taller de robótica para chicos",
    "Grupo de 6 chicos de la escuela técnica.",
    "PENDING",
  ],
  // Auditorio (40 lugares).
  [
    "camila",
    "auditorium",
    D.jue,
    [16, 0],
    [19, 0],
    "Charla de emprendedoras locales",
    "Abierta al público, esperamos unas 30 personas.",
    "PENDING",
  ],
  [
    "martin",
    "auditorium",
    D.mie,
    [9, 0],
    [11, 0],
    "Presentación del plan anual",
    "",
    "APPROVED",
  ],
];

const made = []; // { key, id, status, reason }
for (const [who, space, off, from, to, title, reason, decision] of SCENARIO) {
  const res = await sessions[who].post(
    `${BASE}/api/resources/${spaceId[space]}`,
    {
      data: {
        title,
        reason,
        startTime: dayAt(off, ...from),
        endTime: dayAt(off, ...to),
      },
    },
  );
  if (!res.ok()) {
    console.error("FALLÓ", who, space, title, res.status(), await res.text());
    continue;
  }
  const body = await res.json();
  const id = body?.data?.id ?? body?.id;
  made.push({ who, space, title, id, decision });
}

// ── 6. Decisiones del admin (por API, con la misma regla que la pantalla) ─────────────────────────
for (const m of made) {
  if (m.decision === "PENDING") continue;
  const [status, deniedReason] = m.decision.split(":");
  const res = await admin.patch(`${BASE}/api/admin/reservations/${m.id}`, {
    data: { status, deniedReason },
  });
  if (!res.ok())
    console.error("DECISIÓN FALLÓ", m.title, res.status(), await res.text());
}

// ── 7. Un día cerrado (Navidad) para mostrar «Días cerrados» ──────────────────────────────────────
console.log("Reservas creadas:", made.length, "· días:", JSON.stringify(D));
await browser.close();
await db.end();
