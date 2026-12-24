/**
 * Registro del manual de La Nube (`/docs`): la **única fuente de verdad** de qué páginas tiene.
 *
 * Mismo esquema que las novedades (milestone 28) y las políticas (milestone 19): los datos de
 * cada página (a qué sección pertenece, título, resumen, fecha de revisión) viven acá, en código,
 * y el texto largo en un archivo propio, `src/assets/manual/<sección>/<página>.md` (markdown
 * común, lo dibuja `Markdown`). Las imágenes están en `public/manual/img` (capturas, las genera
 * `scripts/manual/shots.mjs`) y `public/manual/diagrams` (SVG, los genera
 * `scripts/manual/diagrams.mjs`), y se citan como `/manual/img/<id>.png`.
 *
 * ⚠️ **El manual es parte del producto.** Toda funcionalidad nueva o cambiada actualiza la página
 * que la explica **en la misma sesión**, y cambia su `updated` acá. Cómo: ver CLAUDE.md §24.
 * `registry.test.ts` hace cumplir lo mecánico (cada página registrada tiene su archivo, cada
 * archivo está registrado, cada imagen citada existe, cada enlace interno llega a una página).
 *
 * Datos puros: se puede importar desde el cliente, el servidor y los tests.
 */

import type { Permission } from "@/lib/rbac";

/** A quién le sirve una sección (se muestra como etiqueta y ordena el índice). */
export type ManualAudience = "todos" | "usuarios" | "gestion";

export const AUDIENCE_LABELS: Record<ManualAudience, string> = {
  todos: "Para todas las personas",
  usuarios: "Para quienes usan La Nube",
  gestion: "Para el equipo de gestión",
};

export interface ManualPage {
  /** Parte de la URL (`/docs/<sección>/<página>`): una vez publicada, nunca se renombra. */
  slug: string;
  title: string;
  /** Una o dos oraciones para el índice y el `<meta description>`: qué se aprende ahí. */
  summary: string;
  /** Archivo dentro de `src/assets/manual/` (p. ej. `empezar/que-es-la-nube.md`). */
  file: string;
  /** Última vez que se revisó contra el sistema, `YYYY-MM-DD`. */
  updated: string;
  /**
   * Permisos (cualquiera de ellos alcanza) que hacen falta para **ver** la página: la página y su
   * entrada en el índice solo aparecen con la sesión iniciada y alguno de estos permisos. Sin
   * `requires`, es pública. Es una ayuda para no mostrarle a nadie lo que no puede hacer — el texto
   * de la documentación no es secreto (las páginas restringidas las entrega el servidor tras comprobar la sesión: ver `lib/manual/private.ts`).
   */
  requires?: Permission[];
  /** PDF descargable de la misma página (una guía pensada para imprimir o entregar). */
  pdf?: { href: string; label: string };
}

export interface ManualSection {
  slug: string;
  title: string;
  description: string;
  audience: ManualAudience;
  pages: ManualPage[];
}

export const MANUAL: ManualSection[] = [
  {
    slug: "empezar",
    title: "Empezar",
    description:
      "Descripción del sistema, funciones de cada persona y modo de ingreso. Se recomienda comenzar por esta sección.",
    audience: "todos",
    pages: [
      {
        slug: "que-es-la-nube",
        title: "Qué es el sistema y quién hace qué",
        summary:
          "Finalidad del sistema, personas que lo utilizan y funciones que corresponden a cada una.",
        file: "empezar/que-es-la-nube.md",
        updated: "2026-12-23",
      },
    ],
  },
  {
    slug: "guias",
    title: "Guías",
    description:
      "Explicaciones para lectura continua, entrega o impresión: cómo funciona cada procedimiento y por qué.",
    audience: "todos",
    pages: [
      {
        slug: "como-funcionan-las-reservas",
        title: "Cómo funcionan las reservas",
        summary:
          "Las reservas se solicitan y la gestión decide: qué visualiza cada persona, cómo se resuelven las superposiciones y quién controla qué.",
        file: "guias/como-funcionan-las-reservas.md",
        updated: "2026-12-23",
        pdf: {
          href: "/manual/pdf/como-funcionan-las-reservas.pdf",
          label: "Descargar la guía en PDF",
        },
      },
    ],
  },
  {
    slug: "cuenta",
    title: "Cuenta",
    description:
      "Ingreso, seguridad, cambio de datos, asistentes de IA y calendarios.",
    audience: "usuarios",
    pages: [
      {
        slug: "crear-cuenta-e-ingresar",
        title: "Crear la cuenta e ingresar",
        summary:
          "Registro, aceptación de las políticas, ingreso y recuperación del acceso ante el olvido de la contraseña.",
        file: "cuenta/crear-cuenta-e-ingresar.md",
        updated: "2026-12-23",
      },
      {
        slug: "passkeys-y-codigos",
        title: "Passkeys y códigos de recuperación",
        summary:
          "Ingreso con la huella o el PIN del dispositivo y medio alternativo de recuperación ante la pérdida de acceso.",
        file: "cuenta/passkeys-y-codigos.md",
        updated: "2026-12-23",
      },
      {
        slug: "cambio-de-datos",
        title: "Solicitar un cambio de datos",
        summary:
          "Procedimiento para solicitar el cambio del DNI o del motivo para unirse.",
        file: "cuenta/cambio-de-datos.md",
        updated: "2026-12-23",
      },
      {
        slug: "asistentes-de-ia",
        title: "Conectar un asistente de IA",
        summary:
          "Uso de Claude, ChatGPT u otro asistente para consultar La Nube y solicitar reservas mediante una conversación.",
        file: "cuenta/asistentes-de-ia.md",
        updated: "2026-12-23",
      },
      {
        slug: "calendario",
        title: "Agregar reservas y eventos a otro calendario",
        summary:
          "Consulta de la información de La Nube en Google Calendar, Apple Calendario u Outlook.",
        file: "cuenta/calendario.md",
        updated: "2026-12-23",
      },
      {
        slug: "datos-de-la-cuenta",
        title: "Qué información tiene su cuenta",
        summary:
          "Datos que La Nube conserva, políticas aceptadas y cuáles pueden modificarse.",
        file: "cuenta/datos-de-la-cuenta.md",
        updated: "2026-12-23",
      },
    ],
  },
  {
    slug: "usuarios",
    title: "Usar La Nube",
    description: "Solicitud de reservas e inscripción a eventos.",
    audience: "usuarios",
    pages: [
      {
        slug: "pedir-una-reserva",
        title: "Solicitar una reserva",
        summary:
          "Procedimiento para solicitar un horario, consultar su estado y cancelarlo.",
        file: "usuarios/pedir-una-reserva.md",
        updated: "2026-12-23",
      },
      {
        slug: "inscribirse-a-eventos",
        title: "Inscribirse a un evento",
        summary:
          "Inscripción a un evento, eventos que requieren aprobación y cancelación.",
        file: "usuarios/inscribirse-a-eventos.md",
        updated: "2026-12-23",
      },
    ],
  },
  {
    slug: "gestion",
    title: "Para el equipo de gestión",
    description:
      "Tareas habituales de gestión. Solo se muestra con la sesión iniciada, y únicamente lo que su rol permite realizar.",
    audience: "gestion",
    pages: [
      {
        slug: "decidir-reservas",
        title: "Resolver las reservas",
        summary:
          "Consulta de las solicitudes, resolución de superposiciones, aprobación y rechazo.",
        file: "gestion/decidir-reservas.md",
        updated: "2026-12-23",
        requires: ["reservations:manage"],
      },
      {
        slug: "calendario-de-actividades",
        title: "Calendario de actividades",
        summary:
          "Visualización de reservas, eventos, días cerrados y mantenimiento en un único calendario.",
        file: "gestion/calendario-de-actividades.md",
        updated: "2026-12-23",
        requires: ["reservations:manage"],
      },
      {
        slug: "dias-cerrados",
        title: "Días cerrados",
        summary:
          "Fechas en las que el Polo Tecnológico no admite reservas: feriados, vacaciones y cierres por horario.",
        file: "gestion/dias-cerrados.md",
        updated: "2026-12-23",
        requires: ["closed-days:manage"],
      },
      {
        slug: "eventos",
        title: "Eventos: crear e inscribir",
        summary:
          "Organización de un evento, aprobación de inscripciones e invitaciones.",
        file: "gestion/eventos.md",
        updated: "2026-12-23",
        requires: ["events:manage"],
      },
      {
        slug: "checkin",
        title: "Check-in en la puerta",
        summary:
          "Registro de la asistencia a cada sesión e incorporación de quienes llegan sin inscripción.",
        file: "gestion/checkin.md",
        updated: "2026-12-23",
        requires: ["events:checkin"],
      },
      {
        slug: "formularios",
        title: "Formularios de inscripción",
        summary: "Elaboración de los formularios que utilizan los eventos.",
        file: "gestion/formularios.md",
        updated: "2026-12-23",
        requires: ["forms:manage"],
      },
      {
        slug: "noticias",
        title: "Noticias",
        summary: "Redacción, revisión y publicación de una noticia.",
        file: "gestion/noticias.md",
        updated: "2026-12-23",
        requires: ["news:manage", "news:approve"],
      },
      {
        slug: "reportes",
        title: "Reportes",
        summary:
          "Información sobre el uso de La Nube y descarga de los datos en Excel o CSV.",
        file: "gestion/reportes.md",
        updated: "2026-12-23",
        requires: ["reports:view"],
      },
      {
        slug: "usuarios",
        title: "Usuarios",
        summary: "Listado de usuarios registrados, sus roles y las sanciones.",
        file: "gestion/usuarios.md",
        updated: "2026-12-23",
        requires: ["users:manage"],
      },
      {
        slug: "pedidos-de-cambio-de-datos",
        title: "Solicitudes de cambio de datos",
        summary:
          "Aprobación o rechazo de las solicitudes de cambio de DNI o de motivo para unirse.",
        file: "gestion/pedidos-de-cambio-de-datos.md",
        updated: "2026-12-23",
        requires: ["users:profile-requests:review"],
      },
    ],
  },
];

/** Todas las páginas, en el orden del manual (el de la navegación y el de «Anterior/Siguiente»). */
export function allManualPages(): Array<{
  section: ManualSection;
  page: ManualPage;
}> {
  return MANUAL.flatMap((section) =>
    section.pages.map((page) => ({ section, page })),
  );
}

export function getManualPage(sectionSlug: string, pageSlug: string) {
  const section = MANUAL.find((s) => s.slug === sectionSlug);
  const page = section?.pages.find((p) => p.slug === pageSlug);
  return section && page ? { section, page } : null;
}

/** URL pública de una página. */
export const manualPath = (sectionSlug: string, pageSlug: string) =>
  `/docs/${sectionSlug}/${pageSlug}`;

/** La página anterior y la siguiente en el orden del manual (para el pie de cada página). */
export function adjacentManualPages(sectionSlug: string, pageSlug: string) {
  const all = allManualPages();
  const i = all.findIndex(
    (e) => e.section.slug === sectionSlug && e.page.slug === pageSlug,
  );
  return {
    previous: i > 0 ? all[i - 1] : null,
    next: i >= 0 && i < all.length - 1 ? all[i + 1] : null,
  };
}
