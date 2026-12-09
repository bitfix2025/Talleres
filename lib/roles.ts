export type RolUsuario = "ADMIN" | "ENCARGADO" | "TECNICO";

/** Convierte los valores históricos de Supabase al formato que usa la interfaz. */
export function normalizarRol(rol: unknown): RolUsuario {
  const valor = String(rol || "").trim().toUpperCase();
  if (["ADMIN", "ADMINISTRADOR"].includes(valor)) return "ADMIN";
  if (["ENCARGADO", "RECEPCION", "RECEPCIÓN"].includes(valor)) return "ENCARGADO";
  return "TECNICO";
}

/** Convierte el rol de interfaz al enum public.rol_usuario de Supabase. */
export function rolParaBaseDatos(rol: RolUsuario | string): "administrador" | "tecnico" | "recepcion" {
  const valor = normalizarRol(rol);
  if (valor === "ADMIN") return "administrador";
  if (valor === "ENCARGADO") return "recepcion";
  return "tecnico";
}

export function puedeAcceder(rol: RolUsuario | string, pathname: string) {
  const r = normalizarRol(rol);
  if (r === "ADMIN") return true;
  if (r === "TECNICO") return ["/","/reparaciones","/clientes","/equipos"].some(p => pathname === p || pathname.startsWith(p + "/"));
  if (r === "ENCARGADO") return ["/","/reparaciones","/clientes","/equipos","/presupuestos","/inventario","/compras","/ventas"].some(p => pathname === p || pathname.startsWith(p + "/"));
  return pathname === "/";
}

export const MENU_POR_ROL: Record<RolUsuario,string[]> = {
  ADMIN:["/","/reparaciones","/clientes","/equipos","/inventario","/compras","/ventas","/presupuestos","/reportes","/facturacion","/configuracion"],
  ENCARGADO:["/","/reparaciones","/clientes","/equipos","/presupuestos","/inventario","/compras","/ventas"],
  TECNICO:["/","/reparaciones","/clientes","/equipos"],
};
