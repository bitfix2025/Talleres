export type RolUsuario = "ADMIN" | "ENCARGADO" | "TECNICO";

/** Convierte los valores históricos de Supabase y los nombres de la interfaz a un rol único. */
export function normalizarRol(rol: unknown): RolUsuario | null {
  const valor = String(rol ?? "").trim().toUpperCase();
  if (valor === "ADMIN" || valor === "ADMINISTRADOR") return "ADMIN";
  if (valor === "TECNICO" || valor === "TÉCNICO") return "TECNICO";
  if (valor === "ENCARGADO" || valor === "RECEPCION" || valor === "RECEPCIÓN" || valor === "RECEPCIONISTA") return "ENCARGADO";
  return null;
}

/** Valores compatibles con el enum original public.rol_usuario de Supabase. */
export function rolParaBaseDeDatos(rol: RolUsuario): "administrador" | "tecnico" | "recepcion" {
  if (rol === "ADMIN") return "administrador";
  if (rol === "ENCARGADO") return "recepcion";
  return "tecnico";
}

export function puedeAcceder(rol: RolUsuario | string | null | undefined, pathname: string) {
  const r = normalizarRol(rol);
  if (!r) return false;
  if (r === "ADMIN") return true;
  if (r === "TECNICO") return ["/","/reparaciones","/clientes","/equipos"].some(p => pathname === p || pathname.startsWith(p + "/"));
  if (r === "ENCARGADO") return ["/","/reparaciones","/clientes","/equipos","/presupuestos","/inventario","/compras","/ventas"].some(p => pathname === p || pathname.startsWith(p + "/"));
  return false;
}

export const MENU_POR_ROL: Record<RolUsuario,string[]> = {
  ADMIN:["/","/reparaciones","/clientes","/equipos","/inventario","/compras","/ventas","/presupuestos","/reportes","/facturacion","/configuracion"],
  ENCARGADO:["/","/reparaciones","/clientes","/equipos","/presupuestos","/inventario","/compras","/ventas"],
  TECNICO:["/","/reparaciones","/clientes","/equipos"],
};
