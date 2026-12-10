"use client";

import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";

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
    <div className="inline-flex items-center gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-2.5 shadow-sm transition-colors hover:border-[#b9dfcc]">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf7f0] text-[#168653]">
        <TrendingUp size={17} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400">Dólar blue</span>
          <span className="h-1 w-1 rounded-full bg-[#20a464]" />
          <span className="text-[10px] font-medium text-gray-400">Venta</span>
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-base font-bold leading-none tracking-tight tabular-nums text-gray-900">
            {cotizacion ? formato(cotizacion.venta) : "Cargando..."}
          </span>
          <span className="text-[9px] font-medium text-gray-400">{actualizando ? "Actualizando" : "Auto"}</span>
        </div>
      </div>
    </div>
  );
}
