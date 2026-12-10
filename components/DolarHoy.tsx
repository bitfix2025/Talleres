"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CircleDollarSign, RefreshCw } from "lucide-react";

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
      if (activo) setActualizando(true);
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
    <div className="group relative isolate flex w-full max-w-[290px] items-center gap-3 overflow-hidden rounded-2xl border border-[#1c3b2d] bg-[#101815] px-4 py-3 text-white shadow-lg shadow-[#10251b]/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#10251b]/15 sm:w-auto">
      <div className="pointer-events-none absolute -right-7 -top-8 -z-10 h-24 w-24 rounded-full bg-[#18a66b]/20 blur-2xl transition group-hover:bg-[#18a66b]/30" />
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#36c987]/20 bg-[#18a66b]/15 text-[#49d99a]">
        <CircleDollarSign size={21} strokeWidth={1.8} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Dólar hoy</span>
          <span className="rounded-md border border-[#36c987]/20 bg-[#18a66b]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#54dba0]">Blue · venta</span>
        </div>
        <div className="mt-0.5 text-xl font-black leading-tight tracking-tight tabular-nums text-white">
          {cotizacion ? formato(cotizacion.venta) : "Consultando..."}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-white/40">
          <span className={`h-1.5 w-1.5 rounded-full ${cotizacion ? "bg-[#35d38b] shadow-[0_0_7px_#35d38b]" : "bg-amber-400"}`} />
          {actualizando ? "Actualizando cotización" : "Se actualiza automáticamente"}
        </div>
      </div>
      <div className="self-start pt-0.5 text-[#54dba0]/70">
        {actualizando ? <RefreshCw size={14} className="animate-spin" /> : <ArrowUpRight size={15} />}
      </div>
    </div>
  );
}
