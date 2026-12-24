// Contenido de demostración para el manual, **además** de `demo-data.mjs` (que deja las reservas):
// días cerrados, un formulario, dos eventos con inscriptos, noticias y un pedido de cambio de DNI.
//
// Igual que `demo-data.mjs`, todo entra por las rutas reales de la app (con la sesión de cada
// persona), así lo que se captura es lo que hace el sistema. Y con la misma advertencia: **solo
// para una base local descartable**. Corre `demo-data.mjs` antes (renombra las personas).
//
// Uso:  DATABASE_URL=… MANUAL_BASE=http://localhost:3200 node scripts/manual/demo-content.mjs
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
const { chromium } = require("playwright");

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
for (const t of [
  "news_posts",
  "event_participant_members",
  "event_check_ins",
  "event_participants",
  "event_forms",
  "events",
  "forms",
  "profile_change_requests",
]) {
  await db
    .query(`delete from ${t}`)
    .catch((e) => console.warn(`(${t}: ${e.message.split("\n")[0]})`));
}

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
const sa = await api(ADMIN_PERSONAS[1].email); // superadmin: puede todo (noticias, formularios…)
const ana = await api(ADMIN_PERSONAS[0].email);

async function must(label, res) {
  if (!res.ok()) {
    console.error("✗", label, res.status(), (await res.text()).slice(0, 400));
    process.exit(1);
  }
  const body = await res.json().catch(() => ({}));
  console.log("✓", label);
  return body?.data ?? body;
}

// ── Fechas (zona Argentina) ──────────────────────────────────────────────────────────────────────
const AR = -3 * 3600_000;
const ymd = (off) =>
  new Date(Date.now() + AR + off * 86400_000).toISOString().slice(0, 10);

// ── Días cerrados ────────────────────────────────────────────────────────────────────────────────
for (const [title, d] of [
  ["Navidad", "2026-12-25"],
  ["Año Nuevo", "2027-01-01"],
]) {
  await must(
    `día cerrado ${title}`,
    await ana.post(`${BASE}/api/admin/closed-days`, {
      data: {
        title,
        startDate: d,
        endDate: d,
        startTime: null,
        endTime: null,
        source: "MANUAL_HOLIDAY",
      },
    }),
  );
}

// ── Formulario (plantilla) ───────────────────────────────────────────────────────────────────────
const tpl = await must(
  "plantilla de formulario",
  await sa.post(`${BASE}/api/admin/forms`, {
    data: {
      name: "Inscripción a talleres",
      description: "Datos básicos para inscribirse a un taller o una charla.",
      schema: {
        version: 1,
        participant: {
          fields: [
            {
              key: "nombre",
              type: "SHORT_TEXT",
              label: "Nombre",
              required: true,
            },
            {
              key: "apellido",
              type: "SHORT_TEXT",
              label: "Apellido",
              required: true,
            },
            { key: "dni", type: "DNI", label: "DNI", required: true },
          ],
        },
        nodes: [
          {
            kind: "input",
            id: "actividad",
            type: "SHORT_TEXT",
            label: "¿A qué se dedica tu emprendimiento?",
            required: false,
          },
          {
            kind: "input",
            id: "medio",
            type: "SINGLE_SELECT",
            label: "¿Cómo te enteraste del taller?",
            required: true,
            options: [
              "Redes sociales",
              "Por un conocido",
              "En la web de La Nube",
              "Otro",
            ],
          },
        ],
      },
    },
  }),
);

const spaces = Object.fromEntries(
  (await db.query("select id, slug from spaces")).rows.map((r) => [
    r.slug,
    r.id,
  ]),
);
const img = "/images/building.jpg";
const longText =
  "Un taller práctico para quienes recién empiezan. Vamos a ver, paso a paso y con ejemplos reales, cómo organizar el trabajo, qué herramientas usar y cómo evitar los errores más comunes. No hace falta experiencia previa: alcanza con venir con ganas de aprender y de compartir dudas con el resto del grupo.";

// Evento 1: público, aprobación automática, todavía no empezó.
await must(
  "evento 1",
  await ana.post(`${BASE}/api/admin/events`, {
    data: {
      name: "Marketing digital para emprendedoras",
      summary:
        "Un taller práctico para dar los primeros pasos en redes y atraer clientes.",
      description: longText,
      isFeatured: true,
      isPrivate: false,
      eventType: "WORKSHOP",
      status: "PUBLISHED",
      spaceId: spaces["auditorium"],
      startDate: ymd(17),
      endDate: ymd(17 + 6 * 7),
      weekdays: [3],
      startTime: "18:00",
      endTime: "20:00",
      capacity: 30,
      requiresApproval: false,
      checkInEnabled: false,
      imageUrl: img,
      form: {
        templateId: tpl.id,
        slug: "marketing-digital",
        opensAt: `${ymd(-2)}T09:00`,
        closesAt: `${ymd(16)}T20:00`,
      },
    },
  }),
);

// Evento 2: con aprobación manual y check-in; ya tuvo sesiones (jueves anteriores).
const ev2 = await must(
  "evento 2",
  await ana.post(`${BASE}/api/admin/events`, {
    data: {
      name: "Robótica educativa para chicos",
      summary:
        "Ciclo semanal de robótica para chicos de 10 a 14 años, con cupo limitado.",
      description: longText,
      isFeatured: false,
      isPrivate: false,
      eventType: "WORKSHOP",
      status: "PUBLISHED",
      spaceId: spaces["lab"],
      startDate: ymd(-24),
      endDate: ymd(60),
      weekdays: [4],
      startTime: "15:00",
      endTime: "17:00",
      capacity: 12,
      requiresApproval: true,
      checkInEnabled: true,
      imageUrl: img,
      form: {
        templateId: tpl.id,
        slug: "robotica-educativa",
        opensAt: `${ymd(-30)}T09:00`,
        closesAt: `${ymd(55)}T20:00`,
      },
    },
  }),
);

// ── Inscriptos (por el formulario público, como lo haría cada persona) ───────────────────────────
const PEOPLE = [
  ["Lucía", "Fernández", "30111222", "lucia.fernandez@ejemplo.com.ar"],
  ["Martín", "Gómez", "31222333", "martin.gomez@ejemplo.com.ar"],
  ["Camila", "Rojas", "32333444", "camila.rojas@ejemplo.com.ar"],
  ["Joaquín", "Benítez", "33444555", "joaquin.benitez@ejemplo.com.ar"],
  ["Sofía", "Acosta", "34555666", "sofia.acosta@ejemplo.com.ar"],
  ["Tomás", "Herrera", "35666777", "tomas.herrera@ejemplo.com.ar"],
  ["Valentina", "Ruiz", "36777888", "valentina.ruiz@ejemplo.com.ar"],
];
let sent = 0;
const formCache = {};
/** Los ids de los campos los genera el servidor al clonar la plantilla: se leen del formulario público. */
async function fieldIds(slug) {
  if (formCache[slug]) return formCache[slug];
  const form = await (await fetch(`${BASE}/api/forms/${slug}`)).json();
  const byLabel = {};
  (function walk(nodes) {
    for (const n of nodes ?? []) {
      if (n.kind === "input") byLabel[n.label] = n.id;
      if (n.kind === "group") walk(n.children);
    }
  })(form.schema?.nodes ?? form.nodes ?? []);
  return (formCache[slug] = byLabel);
}
async function register(slug, [nombre, apellido, dni, email], medio) {
  sent++;
  const ids = await fieldIds(slug);
  const res = await fetch(`${BASE}/api/forms/${slug}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": `198.51.100.${10 + sent}`,
    },
    body: JSON.stringify({
      email,
      captchaToken: "XXXX.DUMMY.TOKEN.XXXX",
      answers: {
        __primary: { nombre, apellido, dni },
        [ids["¿A qué se dedica tu emprendimiento?"]]: "Emprendimiento propio",
        [ids["¿Cómo te enteraste del taller?"]]: medio,
      },
    }),
  });
  if (!res.ok)
    console.error(
      "✗ inscripción",
      slug,
      email,
      res.status,
      (await res.text()).slice(0, 200),
    );
}
const medios = [
  "Redes sociales",
  "Por un conocido",
  "En la web de La Nube",
  "Redes sociales",
  "Otro",
  "Por un conocido",
  "Redes sociales",
];
for (const [i, p] of PEOPLE.entries())
  await register("marketing-digital", p, medios[i]);
for (const [i, p] of PEOPLE.slice(0, 5).entries())
  await register("robotica-educativa", p, medios[i]);
console.log("✓ inscripciones");

// ── Decisiones sobre el evento con aprobación manual: tres entran, dos quedan para decidir ───────
{
  const rows = (
    await db.query(
      `select p.id, p.display_email from event_participants p where p.event_id = $1 order by p.display_email`,
      [ev2.id ?? ev2.event?.id],
    )
  ).rows;
  const ids = rows.slice(0, 3).map((r) => r.id);
  await must(
    "aprobar 3 inscriptos",
    await ana.post(
      `${BASE}/api/admin/events/${ev2.id ?? ev2.event?.id}/participants/decision`,
      {
        data: { participantIds: ids, decision: "approve" },
      },
    ),
  );
}

// ── Noticias ─────────────────────────────────────────────────────────────────────────────────────
const body = (extra) =>
  `La Nube sigue creciendo y queremos contarte lo que viene. ${extra}\n\n## Qué cambia\n\nA partir de ahora vas a poder organizar tu semana con más facilidad.\n\n## Cómo participar\n\nSumate desde la web, es gratis y lleva un minuto.`;
await must(
  "noticia publicada",
  await sa.post(`${BASE}/api/admin/news`, {
    data: {
      title: "Abrimos la inscripción a los talleres de verano",
      slug: "abrimos-la-inscripcion-a-los-talleres-de-verano",
      summary: "Marketing digital, robótica y mucho más: ya podés anotarte.",
      body: body("Arrancan los talleres de verano."),
      coverImageUrl: img,
      isFeatured: true,
      status: "PUBLISHED",
    },
  }),
);
await must(
  "noticia borrador",
  await sa.post(`${BASE}/api/admin/news`, {
    data: {
      title: "Horarios de atención durante las fiestas",
      slug: "horarios-de-atencion-durante-las-fiestas",
      summary: "Cuándo está abierto La Nube entre Navidad y Año Nuevo.",
      body: body("Les contamos los horarios de las fiestas."),
      coverImageUrl: img,
      isFeatured: false,
      status: "DRAFT",
    },
  }),
);

// ── Un pedido de cambio de DNI (de Tomás) ────────────────────────────────────────────────────────
const tomas = await api(PERSONAS.find((p) => p.key === "tomas").email);
await must(
  "pedido de cambio de DNI",
  await tomas.post(`${BASE}/api/user/profile/change-requests`, {
    data: {
      field: "DNI",
      requestedValue: "35666778",
      justification: "Me equivoqué al cargar el número al registrarme.",
    },
  }),
);

await browser.close();
await db.end();
console.log("Contenido de demostración listo.");
