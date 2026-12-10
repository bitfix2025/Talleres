"use client";

import { useEffect, useState } from "react";

export function useDolarBlue() {
  const [dolarVenta, setDolarVenta] = useState(0);

  useEffect(() => {
    let activo = true;
    const consultar = async () => {
      try {
        const respuesta = await fetch("/api/cotizacion", { cache: "no-store" });
        if (!respuesta.ok) throw new Error("Cotización no disponible");
        const datos = await respuesta.json();
        const valor = Number(datos?.venta);
        if (activo && Number.isFinite(valor) && valor > 0) setDolarVenta(valor);
      } catch {
        // No se calcula con una cotización inventada o vencida.
      }
    };
    void consultar();
    const intervalo = window.setInterval(consultar, 10 * 60 * 1000);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  return dolarVenta;
}