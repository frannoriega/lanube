// Personas ficticias del escenario de demostración del manual. Ninguna es una persona real.
export const PASSWORD = "123123123";

/** Usuarios sin permisos de gestión (los del seed `u1…u8`). */
export const PERSONAS = [
  {
    key: "lucia",
    seedEmail: "u1@lanube.local",
    email: "lucia.fernandez@ejemplo.com.ar",
    name: "Lucía",
    lastName: "Fernández",
    institution: "Estudio Fernández Diseño",
  },
  {
    key: "martin",
    seedEmail: "u2@lanube.local",
    email: "martin.gomez@ejemplo.com.ar",
    name: "Martín",
    lastName: "Gómez",
    institution: "Gómez Soluciones Informáticas",
  },
  {
    key: "camila",
    seedEmail: "u3@lanube.local",
    email: "camila.rojas@ejemplo.com.ar",
    name: "Camila",
    lastName: "Rojas",
    institution: "Cámara de Comercio",
  },
  {
    key: "joaquin",
    seedEmail: "u4@lanube.local",
    email: "joaquin.benitez@ejemplo.com.ar",
    name: "Joaquín",
    lastName: "Benítez",
    institution: "Universidad Nacional",
  },
  {
    key: "sofia",
    seedEmail: "u5@lanube.local",
    email: "sofia.acosta@ejemplo.com.ar",
    name: "Sofía",
    lastName: "Acosta",
    institution: "Escuela Técnica N.º 1",
  },
  {
    key: "valentina",
    seedEmail: "u7@lanube.local",
    email: "valentina.ruiz@ejemplo.com.ar",
    name: "Valentina",
    lastName: "Ruiz",
    institution: "Ruiz Arquitectura",
  },
  {
    key: "tomas",
    seedEmail: "u6@lanube.local",
    email: "tomas.herrera@ejemplo.com.ar",
    name: "Tomás",
    lastName: "Herrera",
    institution: "",
  },
];

/** Gestión: `a1` es un ADMIN (el rol del día a día) y `sa1` el superadministrador. */
export const ADMIN_PERSONAS = [
  {
    key: "ana",
    seedEmail: "a1@lanube.local",
    email: "ana.beltran@ejemplo.com.ar",
    name: "Ana",
    lastName: "Beltrán",
    institution: "La Nube",
    reason: "Equipo de gestión.",
  },
  {
    key: "super",
    seedEmail: "sa1@lanube.local",
    email: "administracion@ejemplo.com.ar",
    name: "Administración",
    lastName: "del sistema",
    institution: "La Nube",
    reason: "Equipo técnico.",
  },
];
