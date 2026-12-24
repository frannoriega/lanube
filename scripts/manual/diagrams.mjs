// Diagramas del manual → `public/manual/diagrams/*.svg`.
//
// Están pensados para gente **no técnica**: pocas cajas, letra grande, un color por idea (ámbar =
// pendiente, verde = aprobada, rojo = rechazada, azul = la persona, gris = gestión) y nada de
// jerga. Son SVG generados desde acá para poder corregir un texto y regenerar todos de una vez
// (`node scripts/manual/diagrams.mjs`), en vez de editar coordenadas a mano.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const OUT = path.join(REPO, "public/manual/diagrams");
fs.mkdirSync(OUT, { recursive: true });

const C = {
  ink: "#0e2a47",
  blue: "#1d4f91",
  blueBg: "#dbeafe",
  amber: "#b45309",
  amberBg: "#fef3c7",
  amberLine: "#f59e0b",
  green: "#15803d",
  greenBg: "#dcfce7",
  red: "#b91c1c",
  redBg: "#fee2e2",
  grey: "#374151",
  greyBg: "#f3f4f6",
  line: "#9ca3af",
};
const FONT = 'font-family="Helvetica, Arial, sans-serif"';

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** Texto en varias líneas, centrado en `cx` (o a la izquierda si `anchor="start"`). */
function text(
  cx,
  y,
  lines,
  { size = 22, weight = 400, fill = C.ink, anchor = "middle", lh = 1.3 } = {},
) {
  const ls = Array.isArray(lines) ? lines : [lines];
  return ls
    .map(
      (l, i) =>
        `<text x="${cx}" y="${y + i * size * lh}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${FONT}>${esc(l)}</text>`,
    )
    .join("\n");
}
const box = (x, y, w, h, fill, stroke, { r = 16, dash = false, sw = 3 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ' stroke-dasharray="10 7"' : ""}/>`;
const arrow = (x1, y1, x2, y2, color = C.line) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="4" marker-end="url(#a)"/>`;
const circle = (cx, cy, n, fill = C.blue) =>
  `<circle cx="${cx}" cy="${cy}" r="22" fill="${fill}"/>${text(cx, cy + 8, String(n), { size: 24, weight: 700, fill: "#fff" })}`;

function svg(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><marker id="a" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="8" orient="auto"><path d="M1,1 L15,8 L1,15 z" fill="${C.line}"/></marker></defs>
<rect width="${w}" height="${h}" fill="#ffffff"/>
${body}
</svg>
`;
}
const write = (name, content) =>
  fs.writeFileSync(path.join(OUT, `${name}.svg`), content);

// ── 1. El recorrido de una solicitud ─────────────────────────────────────────────────────────────
{
  const W = 1200;
  const H = 470;
  const colW = 245;
  const xs = [30, 330, 630, 930];
  const steps = [
    {
      fill: C.blueBg,
      stroke: C.blue,
      t: "La persona pide",
      d: ["Elige el espacio,", "el día y el horario", "y envía la solicitud."],
    },
    {
      fill: C.amberBg,
      stroke: C.amberLine,
      t: "Queda pendiente",
      d: ["Todavía NO está", "reservado. Espera", "la decisión."],
    },
    {
      fill: C.greyBg,
      stroke: C.grey,
      t: "Gestión decide",
      d: [
        "Una persona del equipo",
        "la aprueba o la rechaza",
        "(explicando el motivo).",
      ],
    },
    {
      fill: C.greenBg,
      stroke: C.green,
      t: "Llega el aviso",
      d: [
        "La persona recibe un",
        "aviso en el sistema y",
        "un correo con la decisión.",
      ],
    },
  ];
  let b = "";
  steps.forEach((s, i) => {
    b += box(xs[i], 60, colW, 250, s.fill, s.stroke, { dash: i === 1 });
    b += circle(xs[i] + 38, 60, i + 1, s.stroke);
    b += text(xs[i] + colW / 2, 130, s.t, { size: 26, weight: 700 });
    b += text(xs[i] + colW / 2, 180, s.d, { size: 21, fill: C.grey });
    if (i < 3) b += arrow(xs[i] + colW + 4, 185, xs[i + 1] - 6, 185);
  });
  b += box(30, 350, 1165, 90, C.amberBg, C.amberLine, { sw: 2 });
  b += text(612, 392, "Hasta el paso 3, el horario no está reservado:", {
    size: 24,
    weight: 700,
    fill: C.amber,
  });
  b += text(
    612,
    424,
    "lo confirma una persona de gestión. Nada se reserva solo.",
    { size: 22, fill: C.amber },
  );
  write(
    "recorrido-solicitud",
    svg(W, H, "Recorrido de una solicitud de reserva en cuatro pasos", b),
  );
}

// ── 2. Los estados de una solicitud ──────────────────────────────────────────────────────────────
{
  const W = 1200;
  const H = 420;
  let b = "";
  b += box(30, 150, 260, 130, C.amberBg, C.amberLine, { dash: true });
  b += text(160, 205, "Pendiente", { size: 30, weight: 700, fill: C.amber });
  b += text(160, 245, "esperando decisión", { size: 20, fill: C.amber });
  b += box(520, 40, 280, 130, C.greenBg, C.green);
  b += text(660, 95, "Aprobada", { size: 30, weight: 700, fill: C.green });
  b += text(660, 135, "el horario es de la persona", {
    size: 19,
    fill: C.green,
  });
  b += box(520, 260, 280, 130, C.redBg, C.red);
  b += text(660, 315, "Rechazada", { size: 30, weight: 700, fill: C.red });
  b += text(660, 355, "con el motivo explicado", { size: 19, fill: C.red });
  b += box(900, 150, 270, 130, C.greyBg, C.grey);
  b += text(1035, 205, "Cancelada", { size: 30, weight: 700, fill: C.grey });
  b += text(1035, 240, ["la cancela la persona,", "pendiente o aprobada"], {
    size: 18,
    fill: C.grey,
    lh: 1.25,
  });
  b += arrow(295, 190, 512, 120);
  b += arrow(295, 240, 512, 310);
  b += text(400, 130, "gestión aprueba", {
    size: 19,
    fill: C.green,
    weight: 700,
  });
  b += text(405, 335, "gestión rechaza", {
    size: 19,
    fill: C.red,
    weight: 700,
  });
  b += arrow(805, 105, 905, 185);
  write("estados", svg(W, H, "Estados posibles de una reserva", b));
}

// ── 3. Antes y ahora ────────────────────────────────────────────────────────────────────────────
{
  const W = 1200;
  const H = 520;
  let b = "";
  b += box(30, 30, 560, 460, C.greyBg, C.line, { sw: 2 });
  b += text(310, 85, "Antes: correo, mensajes o calendario", {
    size: 25,
    weight: 700,
    fill: C.grey,
  });
  const antes = [
    "Hay que preguntar si el horario está libre",
    "y esperar la respuesta (ida y vuelta)",
    "Dos personas pueden pedir lo mismo sin saberlo",
    "Los pedidos se pierden entre otros mensajes",
    "No queda registro claro de quién decidió qué",
  ];
  antes.forEach((t, i) => {
    b += text(70, 150 + i * 62, "✗", {
      size: 28,
      fill: C.red,
      anchor: "start",
      weight: 700,
    });
    b += text(110, 150 + i * 62, t, {
      size: 20,
      fill: C.grey,
      anchor: "start",
    });
  });
  b += box(610, 30, 560, 460, C.greenBg, C.green, { sw: 3 });
  b += text(890, 85, "Ahora: en el sistema", {
    size: 25,
    weight: 700,
    fill: C.green,
  });
  const ahora = [
    "La persona ve sola qué horarios están libres",
    "El pedido llega ordenado al panel de gestión",
    "Gestión ve de un vistazo si dos pedidos se pisan",
    "Gestión decide; la persona recibe el aviso",
    "Cada decisión queda registrada (quién y cuándo)",
  ];
  ahora.forEach((t, i) => {
    b += text(650, 150 + i * 62, "✓", {
      size: 28,
      fill: C.green,
      anchor: "start",
      weight: 700,
    });
    b += text(690, 150 + i * 62, t, { size: 20, fill: C.ink, anchor: "start" });
  });
  write(
    "antes-ahora",
    svg(W, H, "Cómo se pedían las reservas antes y cómo se piden ahora", b),
  );
}

// ── 4. Dos personas piden el mismo horario ──────────────────────────────────────────────────────
{
  const W = 1200;
  const H = 560;
  let b = "";
  // línea de tiempo
  b += text(
    30,
    50,
    "Martes — Sala de reuniones (entra un solo grupo a la vez)",
    { size: 23, weight: 700, anchor: "start" },
  );
  const x0 = 120;
  const hour = 110;
  const hours = [13, 14, 15, 16, 17, 18];
  b += `<line x1="${x0}" y1="110" x2="${x0 + hour * 5}" y2="110" stroke="${C.line}" stroke-width="3"/>`;
  hours.forEach((h, i) => {
    b += `<line x1="${x0 + i * hour}" y1="100" x2="${x0 + i * hour}" y2="120" stroke="${C.line}" stroke-width="3"/>`;
    b += text(x0 + i * hour, 90, `${h}:00`, { size: 18, fill: C.grey });
  });
  b += box(x0 + hour * 1, 140, hour * 2, 64, C.amberBg, C.amberLine, {
    dash: true,
    r: 10,
  });
  b += text(x0 + hour * 1.5, 180, "Martín 14 a 16", {
    size: 19,
    weight: 700,
    fill: C.amber,
  });
  b += box(x0 + hour * 2, 220, hour * 2, 64, C.amberBg, C.amberLine, {
    dash: true,
    r: 10,
  });
  b += text(x0 + hour * 3.5, 260, "Camila 15 a 17", {
    size: 19,
    weight: 700,
    fill: C.amber,
  });
  b += box(x0 + hour * 2, 128, hour, 168, "none", C.red, {
    dash: true,
    r: 6,
    sw: 3,
  });
  b += text(x0 + hour * 2.5, 322, "las 15 a 16 se pisan", {
    size: 18,
    weight: 700,
    fill: C.red,
  });
  b += text(
    790,
    175,
    ["Las dos son solicitudes:", "ninguna está reservada todavía."],
    { size: 20, fill: C.grey, anchor: "start" },
  );
  // qué hace gestión
  b += arrow(600, 340, 600, 395);
  b += box(30, 400, 540, 130, C.greyBg, C.grey);
  b += text(300, 440, "Gestión ve el aviso «Se pisan»", {
    size: 23,
    weight: 700,
    fill: C.grey,
  });
  b += text(
    300,
    475,
    [
      "y elige cuál aprobar según su criterio",
      "(orden de llegada, prioridad, necesidad).",
    ],
    { size: 19, fill: C.grey },
  );
  b += box(630, 400, 540, 130, C.greenBg, C.green);
  b += text(900, 440, "Al aprobar una, la otra se rechaza", {
    size: 23,
    weight: 700,
    fill: C.green,
  });
  b += text(
    900,
    475,
    [
      "y a esa persona le llega el aviso.",
      "Antes de confirmar, el sistema pide revisar.",
    ],
    { size: 19, fill: C.green },
  );
  b += arrow(575, 465, 622, 465);
  write(
    "dos-piden-lo-mismo",
    svg(W, H, "Qué pasa si dos personas piden el mismo horario", b),
  );
}

// ── 5. Quién controla qué (capas) ───────────────────────────────────────────────────────────────
{
  const W = 1200;
  const H = 500;
  const rows = [
    {
      fill: C.blueBg,
      stroke: C.blue,
      n: 1,
      t: "Reglas automáticas del sistema",
      d: "Lunes a viernes de 8 a 19, hasta dos semanas hacia adelante, nunca un día cerrado ni en el pasado.",
    },
    {
      fill: C.amberBg,
      stroke: C.amberLine,
      n: 2,
      t: "Aprobación de una persona de gestión",
      d: "Todo pedido espera una decisión humana. Si no se aprueba, no se reserva.",
    },
    {
      fill: C.greyBg,
      stroke: C.grey,
      n: 3,
      t: "Registro de cada decisión",
      d: "Queda anotado quién aprobó o rechazó, cuándo y por qué.",
    },
  ];
  let b = "";
  rows.forEach((r, i) => {
    const y = 30 + i * 150;
    b += box(30, y, 1140, 125, r.fill, r.stroke);
    b += circle(80, y + 62, r.n, r.stroke);
    b += text(125, y + 52, r.t, { size: 26, weight: 700, anchor: "start" });
    b += text(125, y + 90, r.d, { size: 19, fill: C.grey, anchor: "start" });
  });
  write(
    "capas-de-control",
    svg(W, H, "Las tres capas de control sobre las reservas", b),
  );
}

console.log("Diagramas generados en", path.relative(REPO, OUT));
