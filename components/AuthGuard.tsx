import type { ReactNode } from "react";

// MODO DE PRUEBA: acceso sin inicio de sesión.
// Para reactivar el acceso protegido, restaurar el AuthGuard anterior.
export default function AuthGuard({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
