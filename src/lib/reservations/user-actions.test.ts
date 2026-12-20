import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * La pausa de reservas de usuarios (milestone 47) en `requestUserReservation()`: el único
 * punto por el que pasan la web y el conector MCP. Se prueba aislada de la base: lo que importa
 * es **qué se consulta, en qué orden y cómo falla**.
 */
vi.mock("server-only", () => ({}));

const getViewer = vi.fn();
const getBlock = vi.fn();
vi.mock("@/lib/maintenance/server", () => ({
  getViewerForRegisteredUser: (...a: unknown[]) => getViewer(...a),
  getUserReservationsBlock: (...a: unknown[]) => getBlock(...a),
}));

const getSpaceById = vi.fn();
vi.mock("@/lib/db/spaces", () => ({
  getSpaceById: (...a: unknown[]) => getSpaceById(...a),
}));
vi.mock("@/lib/db/reservations", () => ({
  createReservation: vi.fn(),
  createReservationException: vi.fn(),
  deleteReservation: vi.fn(),
}));
vi.mock("@/lib/db/closedDays", () => ({ getActiveClosuresForWindow: vi.fn() }));
vi.mock("@/lib/db/reservationTypes", () => ({
  getReservationTypeByCode: vi.fn(),
  listReservationTypeOptions: vi.fn(),
  preferredTypeCode: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { DomainError } from "@/lib/errors";
import { requestUserReservation } from "./user-actions";

const INPUT = { spaceId: "s1", startMs: 1, endMs: 2, title: "Reunión" };

beforeEach(() => {
  vi.clearAllMocks();
  getViewer.mockResolvedValue({ roleKey: null, isSuperadmin: false });
  // Un espacio inexistente corta el flujo normal con un 404: alcanza para probar que, sin
  // pausa, se sigue adelante.
  getSpaceById.mockResolvedValue(null);
});

describe("requestUserReservation y la pausa de reservas", () => {
  it("con una ventana vigente, responde 503 con el título y qué sigue andando", async () => {
    getBlock.mockResolvedValue({ title: "Reglamento en revisión" });
    const err = await requestUserReservation("u1", INPUT).catch((e) => e);
    expect(err).toBeInstanceOf(DomainError);
    expect(err.status).toBe(503);
    expect(err.message).toContain("Reglamento en revisión");
    expect(err.message).toContain("cancelando");
    // Se frena antes de mirar el espacio o validar nada.
    expect(getSpaceById).not.toHaveBeenCalled();
  });

  it("consulta con quién es la cuenta (rol y superadmin salen de la base)", async () => {
    getViewer.mockResolvedValue({ roleKey: "ADMIN", isSuperadmin: false });
    getBlock.mockResolvedValue(null);
    await requestUserReservation("u1", INPUT).catch(() => undefined);
    expect(getViewer).toHaveBeenCalledWith("u1");
    expect(getBlock).toHaveBeenCalledWith({
      roleKey: "ADMIN",
      isSuperadmin: false,
    });
  });

  it("sin ventana que le toque, el flujo normal sigue", async () => {
    getBlock.mockResolvedValue(null);
    const err = await requestUserReservation("u1", INPUT).catch((e) => e);
    expect(err.status).toBe(404);
    expect(getSpaceById).toHaveBeenCalled();
  });

  it("falla cerrado: si no se puede leer la ventana, no se reserva", async () => {
    getBlock.mockRejectedValue(new Error("db caída"));
    await expect(requestUserReservation("u1", INPUT)).rejects.toThrow(
      "db caída",
    );
    expect(getSpaceById).not.toHaveBeenCalled();
  });
});
