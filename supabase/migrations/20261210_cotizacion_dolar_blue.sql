ALTER TABLE public.ventas
  ADD COLUMN IF NOT EXISTS cotizacion_dolar_blue numeric(12,2);

ALTER TABLE public.ordenes_reparacion
  ADD COLUMN IF NOT EXISTS cotizacion_dolar_blue numeric(12,2);

ALTER TABLE public.pagos_reparacion
  ADD COLUMN IF NOT EXISTS cotizacion_dolar_blue numeric(12,2);

COMMENT ON COLUMN public.ventas.cotizacion_dolar_blue IS 'Cotización dólar blue vendedor utilizada al registrar la venta.';
COMMENT ON COLUMN public.ordenes_reparacion.cotizacion_dolar_blue IS 'Cotización dólar blue vendedor utilizada al guardar el presupuesto.';
COMMENT ON COLUMN public.pagos_reparacion.cotizacion_dolar_blue IS 'Cotización dólar blue vendedor utilizada al registrar el pago.';