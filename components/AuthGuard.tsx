"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const isLoginRoute = pathname === "/login" || pathname.startsWith("/login/");

  useEffect(() => {
    if (isLoginRoute) {
      setChecking(false);
      return;
    }

    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (session) {
        setAuthenticated(true);
        setChecking(false);
      } else {
        setAuthenticated(false);
        setChecking(false);
        router.replace("/login");
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error || !data.session) {
        setAuthenticated(false);
        setChecking(false);
        router.replace("/login");
        return;
      }

      setAuthenticated(true);
      setChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isLoginRoute, router]);

  if (isLoginRoute) return <>{children}</>;

  if (checking || !authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
        <p className="text-sm text-neutral-300">Verificando acceso...</p>
      </main>
    );
  }

  return <>{children}</>;
}
