"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, MessageCircle, Volume2, VolumeX, X } from "lucide-react";
import { supabase } from "../lib/supabase";

type AvisoChat = { id:number; usuario_id:string; orden_id:number; texto:string; created_at:string };

function reproducirSonido() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const ahora = context.currentTime;
    const tonos = [880, 1174.66];
    tonos.forEach((frecuencia, indice) => {
      const oscilador = context.createOscillator();
      const volumen = context.createGain();
      oscilador.type = "sine";
      oscilador.frequency.value = frecuencia;
      volumen.gain.setValueAtTime(0.0001, ahora + indice * 0.13);
      volumen.gain.exponentialRampToValueAtTime(0.16, ahora + indice * 0.13 + 0.025);
      volumen.gain.exponentialRampToValueAtTime(0.0001, ahora + indice * 0.13 + 0.18);
      oscilador.connect(volumen);
      volumen.connect(context.destination);
      oscilador.start(ahora + indice * 0.13);
      oscilador.stop(ahora + indice * 0.13 + 0.2);
    });
    window.setTimeout(() => void context.close(), 700);
  } catch (error) {
    console.warn("No se pudo reproducir el sonido de notificación", error);
  }
}

export default function NotificacionesChatGlobales() {
  const router = useRouter();
  const pathname = usePathname();
  const [aviso, setAviso] = useState<AvisoChat | null>(null);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [sonidoActivo, setSonidoActivo] = useState(false);

  const avisar = useCallback(() => {
    if (sonidoActivo) reproducirSonido();
  }, [sonidoActivo]);

  useEffect(() => {
    let activo = true;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!activo || !user) return;
      setUsuarioId(user.id);
      setSonidoActivo(window.localStorage.getItem("talleres-sonido-" + user.id) === "true");
      canal = supabase.channel("avisos-globales-" + user.id)
        .on("postgres_changes", {
          event: "INSERT", schema: "public", table: "notificaciones_orden",
          filter: "usuario_id=eq." + user.id
        }, (payload) => {
          const nuevo = payload.new as AvisoChat;
          if (!activo) return;
          avisar();
          const ordenAbierta = pathname === "/reparaciones/" + nuevo.orden_id;
          if (!ordenAbierta) setAviso(nuevo);
          if (!ordenAbierta && "Notification" in window && Notification.permission === "granted") {
            new Notification("Talleres · Orden #" + nuevo.orden_id, { body: nuevo.texto });
          }
        })
        .on("postgres_changes", {
          event: "INSERT", schema: "public", table: "notificaciones_tecnico",
          filter: "tecnico_id=eq." + user.id
        }, () => {
          if (activo) avisar();
        })
        .subscribe();
    })();
    return () => { activo = false; if (canal) void supabase.removeChannel(canal); };
  }, [pathname, avisar]);

  const cambiarSonido = async () => {
    if (!usuarioId) return;
    const nuevoEstado = !sonidoActivo;
    setSonidoActivo(nuevoEstado);
    window.localStorage.setItem("talleres-sonido-" + usuarioId, String(nuevoEstado));
    if (nuevoEstado) {
      reproducirSonido();
      if ("Notification" in window && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch {}
      }
    }
  };

  const abrir = async () => {
    if (!aviso) return;
    await supabase.from("notificaciones_orden").update({ leida: true }).eq("id", aviso.id).eq("usuario_id", aviso.usuario_id);
    const id = aviso.orden_id;
    setAviso(null);
    router.push("/reparaciones/" + id);
  };

  return <>
    <button
      type="button"
      onClick={() => void cambiarSonido()}
      title={sonidoActivo ? "Silenciar notificaciones" : "Activar sonido de notificaciones"}
      aria-label={sonidoActivo ? "Silenciar notificaciones" : "Activar sonido de notificaciones"}
      className="fixed bottom-5 left-5 z-[99] inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-700 shadow-lg transition hover:bg-gray-50"
    >
      {sonidoActivo ? <Volume2 size={16} className="text-green-600"/> : <VolumeX size={16} className="text-gray-400"/>}
      {sonidoActivo ? "Sonido activado" : "Activar sonido"}
    </button>
    {aviso && <div className="fixed bottom-20 right-5 z-[100] w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-green-200 bg-white p-4 shadow-2xl">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700"><MessageCircle size={20}/></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-gray-900">Nuevo mensaje · Orden #{aviso.orden_id}</p>
          <p className="mt-1 text-xs leading-5 text-gray-600">{aviso.texto}</p>
          <button type="button" onClick={()=>void abrir()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#16a34a] px-3 py-2 text-xs font-bold text-white hover:bg-[#15803d]"><BellRing size={14}/> Abrir conversación</button>
        </div>
        <button type="button" onClick={()=>setAviso(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"><X size={16}/></button>
      </div>
    </div>}
  </>;
}
