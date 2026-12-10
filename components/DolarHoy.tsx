"use client";

import { useEffect, useState } from "react";

type Cotizacion = { venta: number; fechaActualizacion: string | null };

const formato = (valor: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(valor);

export default function DolarHoy() {
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [actualizando, setActualizando] = useState(true);

  useEffect(() => {
    let activo = true;
    const consultar = async () => {
      try {
        const respuesta = await fetch("/api/cotizacion", { cache: "no-store" });
        if (!respuesta.ok) throw new Error("Cotización no disponible");
        const datos = await respuesta.json();
        if (activo && Number(datos.venta) > 0) {
          setCotizacion({
            venta: Number(datos.venta),
            fechaActualizacion: datos.fechaActualizacion || null,
          });
        }
      } catch {
        // Conservamos la última cotización válida si el servicio falla.
      } finally {
        if (activo) setActualizando(false);
      }
    };
    void consultar();
    const intervalo = window.setInterval(consultar, 10 * 60 * 1000);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 shadow-sm">
      <span className="h-1.5 w-1.5 rounded-full bg-[#18a66b]" />
      <span className="text-[10px] font-medium text-gray-500">Dólar blue</span>
      <span className="text-xs font-bold tabular-nums text-gray-900">
        {cotizacion ? formato(cotizacion.venta) : "Cargando..."}
      </span>
      <span className="text-[9px] text-gray-400">venta</span>
    </div>
  );
}
