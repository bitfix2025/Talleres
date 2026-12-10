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
        // Si la API falla, no mostramos un valor inventado ni reemplazamos el último válido.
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
    <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
      <span className="text-[11px] font-semibold text-gray-500">Dólar hoy</span>
      <span className="text-sm font-black text-gray-900">
        {cotizacion ? formato(cotizacion.venta) : "Actualizando..."}
      </span>
      <span className="text-[10px] text-gray-400">venta</span>
    </div>
  );
}