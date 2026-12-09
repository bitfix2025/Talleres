"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, MessageCircle, X } from "lucide-react";
import { supabase } from "../lib/supabase";

type AvisoChat = { id:number; usuario_id:string; orden_id:number; texto:string; created_at:string };

export default function NotificacionesChatGlobales() {
  const router = useRouter();
  const pathname = usePathname();
  const [aviso, setAviso] = useState<AvisoChat | null>(null);

  useEffect(() => {
    let activo = true;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!activo || !user) return;
      canal = supabase.channel("avisos-chat-globales-" + user.id)
        .on("postgres_changes", {
          event: "INSERT", schema: "public", table: "notificaciones_orden",
          filter: "usuario_id=eq." + user.id
        }, (payload) => {
          const nuevo = payload.new as AvisoChat;
          if (!activo) return;
          const ordenAbierta = pathname === "/reparaciones/" + nuevo.orden_id;
          if (!ordenAbierta) setAviso(nuevo);
          if (!ordenAbierta && typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
            new Notification("Talleres · Orden #" + nuevo.orden_id, { body: nuevo.texto });
          }
        }).subscribe();
    })();
    return () => { activo = false; if (canal) void supabase.removeChannel(canal); };
  }, [pathname]);

  const abrir = async () => {
    if (!aviso) return;
    await supabase.from("notificaciones_orden").update({ leida: true }).eq("id", aviso.id).eq("usuario_id", aviso.usuario_id);
    const id = aviso.orden_id;
    setAviso(null);
    router.push("/reparaciones/" + id);
  };

  if (!aviso) return null;
  return <div className="fixed bottom-5 right-5 z-[100] w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-green-200 bg-white p-4 shadow-2xl">
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700"><MessageCircle size={20}/></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-gray-900">Nuevo mensaje · Orden #{aviso.orden_id}</p>
        <p className="mt-1 text-xs leading-5 text-gray-600">{aviso.texto}</p>
        <button type="button" onClick={()=>void abrir()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#16a34a] px-3 py-2 text-xs font-bold text-white hover:bg-[#15803d]"><BellRing size={14}/> Abrir conversación</button>
      </div>
      <button type="button" onClick={()=>setAviso(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"><X size={16}/></button>
    </div>
  </div>;
}
