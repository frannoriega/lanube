import "server-only";
import { nowMs } from "@/lib/clock";
import {
  createReservation,
  createReservationException,
  deleteReservation,
  type ReservationWithRelations,
} from "@/lib/db/reservations";
import { getActiveClosuresForWindow } from "@/lib/db/closedDays";
import {
  getReservationTypeByCode,
  listReservationTypeOptions,
  preferredTypeCode,
} from "@/lib/db/reservationTypes";
import { getSpaceById } from "@/lib/db/spaces";
import { DomainError } from "@/lib/errors";
import { userReservationsPausedMessage } from "@/lib/maintenance/evaluate";
import {
  getUserReservationsBlock,
  getViewerForRegisteredUser,
} from "@/lib/maintenance/server";
import { prisma } from "@/lib/prisma";
import { unixMsToDate } from "@/lib/unix-ms";
import {
  validateAgainstClosures,
  titleFromDescription,
  validateReservationReason,
  validateReservationTitle,
  validateUserReservationWindow,
} from "./user-rules";

/**
 * Acciones de reserva **de un usuario sobre sus propias reservas** (milestone 20, slice 1).
 *
 * Antes estas reglas vivían en el route handler `POST/DELETE /api/resources/[spaceId]`, y
 * cualquier segundo cliente que llamara a `createReservation()` directo (el conector MCP) se
 * las habría salteado: grilla de 15 minutos, nada en el pasado, ventana
 * horaria del predio, tipo de reserva válido, y que solo se cancele lo propio. Ahora el route
 * handler y el endpoint MCP llaman a estas funciones, así que **las reglas son las mismas
 * porque son el mismo código**.
 *
 * Todas las fallas de negocio salen como {@link DomainError} con el mismo mensaje en
 * castellano que veía la web; el route las convierte en 4xx con `apiCatch`, y el MCP en un
 * resultado de tool con `isError: true` para que el asistente pueda corregirse solo.
 */

/** De dónde vino una solicitud de reserva. `null`/ausente = la web. */
export interface ReservationOriginInput {
  /** Nombre del asistente tal como lo declaró su cliente OAuth ("Claude"). */
  clientName: string;
}

export interface RequestUserReservationInput {
  spaceId: string;
  startMs: number;
  endMs: number;
  /** Título corto (milestone 35). Si falta, sale de la primera línea de `reason`. */
  title?: string | null;
  /** Descripción opcional (la columna `reason`). */
  reason?: string | null;
  /** Código de `ReservationType`; si falta, "MEETING" (igual que la web). */
  eventType?: string | null;
  /** Presente cuando la pidió un asistente conectado por MCP (milestone 20). */
  origin?: ReservationOriginInput;
  /**
   * Días de horizonte de quien reserva, de **sus** permisos: `bookingHorizonDaysFor(...)`
   * (milestone 42). Sin valor, el de cualquier usuario (dos semanas).
   */
  horizonDays?: number;
}

/**
 * Pide una reserva para `registeredUserId`. Queda PENDIENTE de aprobación del admin, como
 * desde la web. Tira {@link DomainError} si incumple cualquier regla.
 */
export async function requestUserReservation(
  registeredUserId: string,
  input: RequestUserReservationInput,
): Promise<ReservationWithRelations> {
  // Pausa de reservas de usuarios (milestone 47). Va **primero**: quien está en pausa tiene que
  // ver ese motivo y no un error de validación. Falla cerrado (si no se puede leer la ventana,
  // no se reserva) y no alcanza a un superadmin ni a quien no está en la audiencia. Es el único
  // punto por el que pasan la web y el conector MCP. **Cancelar no la consulta** a propósito.
  const pause = await getUserReservationsBlock(
    await getViewerForRegisteredUser(registeredUserId),
  );
  if (pause) throw new DomainError(userReservationsPausedMessage(pause), 503);

  // Un espacio no reservable responde igual que uno inexistente: la página de reserva ya
  // daba 404, pero la API aceptaba el id igual (se cerró al extraer esto, milestone 20).
  const space = await getSpaceById(input.spaceId);
  if (!space || !space.isReservable)
    throw new DomainError("Espacio no encontrado", 404);

  // Mismos largos máximos que el formulario: antes solo los limitaba la UI. El título es lo
  // obligatorio; la descripción es opcional. Un cliente que solo manda el texto (el conector
  // MCP anterior al milestone 35) obtiene su título de la primera línea.
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  const reasonViolation = validateReservationReason(reason);
  if (reasonViolation) throw new DomainError(reasonViolation);
  const title =
    (typeof input.title === "string" ? input.title.trim() : "") ||
    titleFromDescription(reason);
  const titleViolation = validateReservationTitle(title);
  if (titleViolation) throw new DomainError(titleViolation);

  // El formulario ya no pide el tipo (milestone 35): sin uno explícito se usa «Reunión» y, si
  // un admin la borró del catálogo, el primero que haya.
  const explicitType =
    typeof input.eventType === "string" && input.eventType
      ? input.eventType
      : null;
  const typeCode =
    explicitType ??
    preferredTypeCode(await listReservationTypeOptions(), "MEETING");
  if (!typeCode || !(await getReservationTypeByCode(typeCode)))
    throw new DomainError("Tipo de reserva inválido");

  const violation = validateUserReservationWindow(
    input.startMs,
    input.endMs,
    nowMs(),
    input.horizonDays,
  );
  if (violation) throw new DomainError(violation);

  // Días cerrados (milestone 23): feriados, vacaciones y cierres parciales. Después de las
  // reglas de apertura para que el mensaje más específico del motivo solo aparezca cuando
  // la ventana ya era reservable en un día normal.
  const closureViolation = validateAgainstClosures(
    input.startMs,
    input.endMs,
    await getActiveClosuresForWindow(input.startMs, input.endMs),
  );
  if (closureViolation) throw new DomainError(closureViolation);

  const reservation = await createReservation({
    reservableType: "USER",
    reservableId: registeredUserId,
    spaceId: input.spaceId,
    eventType: typeCode,
    title,
    reason,
    startTime: unixMsToDate(input.startMs),
    endTime: unixMsToDate(input.endMs),
  });

  // La marca de origen se escribe aparte en lugar de sumarle un parámetro a la función SQL
  // `create_reservation()`: es un dato informativo para el admin (el chip "Vía asistente"),
  // no participa de ninguna regla, y así no hay que recrear la función.
  if (input.origin) {
    await prisma.reservation.update({
      where: { id: reservation.id },
      data: { origin: "ASSISTANT", originClientName: input.origin.clientName },
    });
    return {
      ...reservation,
      origin: "ASSISTANT",
      originClientName: input.origin.clientName,
    };
  }
  return reservation;
}

export interface CancelUserReservationInput {
  reservationId: string;
  /**
   * Inicio nominal (ms) de **una** ocurrencia de una reserva recurrente: cancela solo esa
   * ocurrencia (milestone 5). Ausente = cancela la reserva completa.
   */
  occurrenceStartMs?: number | null;
}

/**
 * Cancela una reserva propia (o una ocurrencia de una recurrente). Tira {@link DomainError}
 * si la reserva no existe, no es del usuario, o ya empezó.
 */
export async function cancelUserReservation(
  registeredUserId: string,
  input: CancelUserReservationInput,
): Promise<void> {
  // Se busca ya filtrada por dueño: una reserva ajena responde igual que una inexistente
  // (404), sin confirmar que el id existe.
  const existing = await prisma.reservation.findFirst({
    where: {
      id: input.reservationId,
      reservableType: "USER",
      reservableId: registeredUserId,
    },
  });
  if (!existing) throw new DomainError("Reserva no encontrada", 404);

  if (input.occurrenceStartMs != null) {
    if (!existing.isRecurring)
      throw new DomainError(
        "Esta reserva no es recurrente; cancelá la reserva completa",
      );
    const ms = Number(input.occurrenceStartMs);
    if (!Number.isFinite(ms))
      throw new DomainError("occurrenceStartTime inválido");
    await createReservationException(input.reservationId, unixMsToDate(ms), {
      isCancelled: true,
    });
    return;
  }

  // Vía la función de dominio, no prisma.delete: esa se niega a borrar una reserva que ya
  // empezó (lo que además desvincularía sus check-ins, porque check_ins.reservation_id es
  // ON DELETE SET NULL). Las filas del ledger cascadean — antes de la FK que agregó
  // 20260924100000 quedaban huérfanas y seguían ocupando el lugar.
  await deleteReservation(input.reservationId);
}
