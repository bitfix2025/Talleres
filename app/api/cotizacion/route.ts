import { NextResponse } from "next/server";

export const revalidate = 300;

export async function GET() {
  try {
    const respuesta = await fetch("https://dolarapi.com/v1/dolares/blue", {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (!respuesta.ok) {
      return NextResponse.json({ error: "No se pudo consultar la cotización." }, { status: 502 });
    }
    const datos = await respuesta.json();
    const venta = Number(datos?.venta);
    if (!Number.isFinite(venta) || venta <= 0) {
      return NextResponse.json({ error: "La cotización recibida no es válida." }, { status: 502 });
    }
    return NextResponse.json({
      venta,
      fechaActualizacion: datos.fechaActualizacion || null,
    }, {
      headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json({ error: "Servicio de cotización temporalmente no disponible." }, { status: 503 });
  }
}