import { describe, expect, it } from "vitest";
import { MAINTENANCE_PRESETS } from "@/lib/maintenance/presets";
import { maintenanceInputSchema } from "./maintenance";

const base = {
  title: "Reservas en pausa",
  reasonMd: "Estamos trabajando en el reglamento.",
  mode: "READ_ONLY" as const,
  areas: ["user-reservations"],
  audience: ["@none"],
  startsAt: null,
  endsAt: null,
};

describe("maintenanceInputSchema: audiencia (milestone 47)", () => {
  it("acepta una audiencia en un área que la admite", () => {
    expect(maintenanceInputSchema.safeParse(base).success).toBe(true);
    expect(
      maintenanceInputSchema.safeParse({
        ...base,
        audience: ["@none", "COMUNICADOR"],
      }).success,
    ).toBe(true);
  });
  it("vacía es válida en cualquier área (= todas las personas)", () => {
    expect(
      maintenanceInputSchema.safeParse({
        ...base,
        areas: ["all"],
        audience: [],
      }).success,
    ).toBe(true);
  });
  it("rechaza una audiencia en un área que no la admite (rutas, correos)", () => {
    for (const areas of [["all"], ["reservations"], ["event-emails"]]) {
      expect(
        maintenanceInputSchema.safeParse({ ...base, areas }).success,
        areas.join(),
      ).toBe(false);
    }
  });
  it("rechaza una audiencia si alguna de las áreas no la admite", () => {
    expect(
      maintenanceInputSchema.safeParse({
        ...base,
        areas: ["user-reservations", "news"],
      }).success,
    ).toBe(false);
  });
  it("rechaza elementos repetidos o con forma inválida", () => {
    expect(
      maintenanceInputSchema.safeParse({
        ...base,
        audience: ["@none", "@none"],
      }).success,
    ).toBe(false);
    expect(
      maintenanceInputSchema.safeParse({ ...base, audience: ["a b"] }).success,
    ).toBe(false);
  });
});

describe("atajos del formulario", () => {
  it("todos son ventanas válidas para el esquema", () => {
    for (const p of MAINTENANCE_PRESETS) {
      const parsed = maintenanceInputSchema.safeParse({
        ...p.values,
        startsAt: null,
        endsAt: null,
      });
      expect(parsed.success, p.id).toBe(true);
    }
  });
  it("la pausa de reservas apunta a las cuentas sin rol", () => {
    const p = MAINTENANCE_PRESETS.find(
      (x) => x.id === "user-reservations-pause",
    );
    expect(p?.values.audience).toEqual(["@none"]);
    expect(p?.values.areas).toEqual(["user-reservations"]);
    expect(p?.values.mode).toBe("READ_ONLY");
  });
});
