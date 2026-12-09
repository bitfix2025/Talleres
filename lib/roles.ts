export type RolUsuario = "ADMIN" | "ENCARGADO" | "TECNICO";

/** Normaliza los nombres históricos de roles guardados en Supabase. */
export function normalizarRol(rol: unknown): RolUsuario | null {
  const valor = String(rol ?? "").trim().toUpperCase();
  if (valor === "ADMIN" || valor === "ADMINISTRADOR") return "ADMIN";
  if (valor === "TECNICO" || valor === "TÉCNICO") return "TECNICO";
  if (valor === "ENCARGADO" || valor === "RECEPCION" || valor === "RECEPCIÓN" || valor === "RECEPCIONISTA") return "ENCARGADO";
  return null;
}

/** Valores compatibles con el enum public.rol_usuario de Supabase. */
export function rolParaBaseDeDatos(rol: RolUsuario): "administrador" | "tecnico" | "recepcion" {
  if (rol === "ADMIN") return "administrador";
  if (rol === "ENCARGADO") return "recepcion";
  return "tecnico";
}

/** Rutas de la aplicación permitidas para cada perfil. */
export function puedeAcceder(rol: RolUsuario | string | null | undefined, pathname: string) {
  const r = normalizarRol(rol);
  if (!r) return false;
  if (r === "ADMIN") return true;
  if (r === "TECNICO" && (pathname === "/reparaciones/nueva" || pathname.startsWith("/reparaciones/nueva/") || /\/comprobante(?:\/|$)/.test(pathname) || /\/presupuesto(?:\/|$)/.test(pathname))) return false;

  const rutas: Record<Exclude<RolUsuario, "ADMIN">, string[]> = {
    TECNICO: ["/", "/mis-reparaciones", "/reparaciones", "/clientes", "/equipos"],
    ENCARGADO: ["/", "/reparaciones", "/clientes", "/equipos", "/presupuestos"],
  };

  return rutas[r].some((ruta) => ruta === "/" ? pathname === "/" : pathname === ruta || pathname.startsWith(ruta + "/"));
}

export const MENU_POR_ROL: Record<RolUsuario, string[]> = {
  ADMIN: ["/", "/reparaciones", "/clientes", "/equipos", "/inventario", "/compras", "/ventas", "/presupuestos", "/reportes", "/facturacion", "/configuracion"],
  ENCARGADO: ["/", "/reparaciones", "/clientes", "/equipos", "/presupuestos"],
  TECNICO: ["/", "/mis-reparaciones", "/reparaciones", "/clientes", "/equipos"],
};
