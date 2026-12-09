-- Corrige instalaciones donde reparacion_repuestos ya existía sin taller_id.
-- El consumo de inventario usa esta columna para asociar cada salida al taller.

ALTER TABLE public.reparacion_repuestos
  ADD COLUMN IF NOT EXISTS taller_id bigint;

-- Recupera el taller desde la orden para las filas históricas.
UPDATE public.reparacion_repuestos rr
SET taller_id = o.taller_id
FROM public.ordenes_reparacion o
WHERE o.id = rr.orden_id
  AND rr.taller_id IS NULL;

-- La función de consumo inserta siempre taller_id; dejamos la columna obligatoria.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.reparacion_repuestos
    WHERE taller_id IS NULL
  ) THEN
    RAISE EXCEPTION 'No se pudo completar taller_id en reparacion_repuestos. Revisá las órdenes asociadas antes de continuar.';
  END IF;
END;
$$;

ALTER TABLE public.reparacion_repuestos
  ALTER COLUMN taller_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reparacion_repuestos_taller
  ON public.reparacion_repuestos(taller_id);
