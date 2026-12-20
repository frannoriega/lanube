-- ============================================================================
-- Milestone 47 — «audiencia» de una ventana de mantenimiento.
--
-- `audience` son las claves de rol (Role.key) o el valor especial '@none' (cuentas sin rol)
-- a las que aplica la ventana. **Vacía = todas las personas**: es el comportamiento de toda
-- ventana existente, así que esta migración no cambia nada de lo que ya rige.
--
-- La base no conoce qué áreas admiten audiencia (vive en src/lib/maintenance/areas.ts, flag
-- `supportsAudience`): esa regla se valida en la app (esquema Zod) y, para el botón de
-- emergencia, solo se controla lo mínimo (ver `maintenance_start`).
-- ============================================================================

ALTER TABLE "maintenance_windows"
  ADD COLUMN "audience" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Las funciones de emergencia (migración 20261006110000) se recrean: `maintenance_status()`
-- suma la columna `audience` y `maintenance_start()` recibe `p_audience`. Cambian la firma, y
-- `CREATE OR REPLACE` dejaría la vieja al lado (una llamada de 4 argumentos sería ambigua),
-- así que se descartan primero. Quien las llamaba con los argumentos de antes sigue andando.
DROP FUNCTION IF EXISTS maintenance_status();
DROP FUNCTION IF EXISTS maintenance_start(text, text, text, text[], interval);

CREATE FUNCTION maintenance_status()
RETURNS TABLE (
  id text,
  state text,
  mode text,
  areas text[],
  audience text[],
  title text,
  starts_at timestamptz,
  ends_at timestamptz
) AS $$
  SELECT
    w.id,
    CASE WHEN w.starts_at IS NOT NULL AND w.starts_at > maintenance_now_ms()
         THEN 'scheduled' ELSE 'active' END,
    w.mode::text,
    w.areas,
    w.audience,
    w.title,
    to_timestamp(w.starts_at / 1000.0),
    to_timestamp(w.ends_at / 1000.0)
  FROM maintenance_windows w
  WHERE w.ended_at IS NULL
    AND (w.ends_at IS NULL OR w.ends_at > maintenance_now_ms())
  ORDER BY w.created_at;
$$ LANGUAGE sql STABLE;

-- Igual que antes, más `p_audience` (opcional; vacío = todas las personas). Ejemplo, la
-- pausa de reservas de usuarios (cuentas sin rol):
--
--   SELECT maintenance_start('Reservas en pausa', 'Texto **markdown**', 'READ_ONLY',
--                            ARRAY['user-reservations'], NULL, ARRAY['@none']);
--
-- Ids de área vigentes: all, signup, password-recovery, reservations, events, news,
-- event-emails, user-reservations. Solo `user-reservations` admite audiencia.
CREATE FUNCTION maintenance_start(
  p_title text,
  p_reason_md text,
  p_mode text,
  p_areas text[],
  p_for interval DEFAULT NULL,
  p_audience text[] DEFAULT ARRAY[]::text[]
) RETURNS text AS $$
DECLARE
  new_id text := 'sql_' || gen_random_uuid()::text;
BEGIN
  IF coalesce(btrim(p_title), '') = '' THEN
    RAISE EXCEPTION 'maintenance_start: el título es obligatorio';
  END IF;
  IF coalesce(btrim(p_reason_md), '') = '' THEN
    RAISE EXCEPTION 'maintenance_start: el motivo es obligatorio';
  END IF;
  IF p_mode NOT IN ('NOTICE', 'READ_ONLY', 'UNAVAILABLE') THEN
    RAISE EXCEPTION 'maintenance_start: modo inválido "%" (NOTICE, READ_ONLY o UNAVAILABLE)', p_mode;
  END IF;
  IF p_areas IS NULL OR cardinality(p_areas) = 0 THEN
    RAISE EXCEPTION 'maintenance_start: elegí al menos un área';
  END IF;
  IF p_mode = 'UNAVAILABLE' AND 'all' = ANY (p_areas) THEN
    RAISE EXCEPTION 'maintenance_start: "all" solo admite NOTICE o READ_ONLY';
  END IF;
  IF cardinality(coalesce(p_audience, ARRAY[]::text[])) > 0
     AND EXISTS (SELECT 1 FROM unnest(p_areas) a WHERE a <> 'user-reservations') THEN
    RAISE EXCEPTION 'maintenance_start: la audiencia solo se puede usar con el área user-reservations';
  END IF;

  INSERT INTO maintenance_windows (id, title, reason_md, mode, areas, audience, ends_at)
  VALUES (
    new_id,
    btrim(p_title),
    btrim(p_reason_md),
    p_mode::maintenance_modes,
    p_areas,
    coalesce(p_audience, ARRAY[]::text[]),
    CASE WHEN p_for IS NULL THEN NULL
         ELSE maintenance_now_ms() + (EXTRACT(EPOCH FROM p_for) * 1000)::bigint END
  );
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;
