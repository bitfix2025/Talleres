"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { normalizarRol, puedeAcceder, type RolUsuario } from "@/lib/roles";

export default function RoleGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const isPublicRoute = pathname === "/login" || pathname.startsWith("/login/");

  useEffect(() => {
    if (isPublicRoute) {
      setAllowed(true);
      setChecking(false);
      return;
    }

    let active = true;
    setChecking(true);
    setAllowed(false);

    async function verifyRole() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError || !user) {
        router.replace("/login");
        return;
      }

      const { data: perfil, error } = await supabase
        .from("perfiles")
        .select("rol,activo")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;
      if (error || !perfil || perfil.activo !== true) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const rol = normalizarRol(perfil.rol) as RolUsuario | null;
      if (!rol) {
        setAllowed(false);
        setChecking(false);
        return;
      }

      if (!puedeAcceder(rol, pathname)) {
        setAllowed(false);
        setChecking(false);
        router.replace("/");
        return;
      }

      setAllowed(true);
      setChecking(false);
    }

    void verifyRole();
    return () => { active = false; };
  }, [pathname, router, isPublicRoute]);

  if (isPublicRoute) return <>{children}</>;
  if (checking) {
    return <main className="flex min-h-screen items-center justify-center bg-[#f4f7f5] text-sm text-gray-500">Verificando permisos...</main>;
  }
  if (!allowed) {
    return <main className="flex min-h-screen items-center justify-center bg-[#f4f7f5] p-6 text-center text-sm text-gray-600">No tenés permisos para acceder a esta sección.</main>;
  }
  return <>{children}</>;
}
