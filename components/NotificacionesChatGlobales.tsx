"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, MessageCircle, Volume2, VolumeX, X } from "lucide-react";
import { supabase } from "../lib/supabase";

type AvisoChat = { id:number; usuario_id:string; orden_id:number; texto:string; created_at:string; origen?:"orden"|"tecnico"; titulo?:string };

export default function NotificacionesChatGlobales() {
  const router = useRouter();
  const pathname = usePathname();
  const [aviso, setAviso] = useState<AvisoChat | null>(null);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [sonidoActivo, setSonidoActivo] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const avisosProcesadosRef = useRef<Set<string>>(new Set());

  const reproducirSonido = useCallback(async () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioContextRef.current) audioContextRef.current = new AudioContextClass();
      const context = audioContextRef.current;
      if (context.state !== "running") await context.resume();
      const ahora = context.currentTime;
      [880, 1174.66].forEach((frecuencia, indice) => {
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
    } catch (error) {
      console.warn("No se pudo reproducir el sonido de notificación", error);
    }
  }, []);

  const avisar = useCallback(() => {
    if (sonidoActivo) void reproducirSonido();
  }, [sonidoActivo, reproducirSonido]);

  const procesarAviso = useCallback((nuevo: AvisoChat, origen = "orden") => {
    const clave = origen + "-" + nuevo.id;
    if (avisosProcesadosRef.current.has(clave)) return;
    avisosProcesadosRef.current.add(clave);
    avisar();
    const ordenAbierta = pathname === "/reparaciones/" + nuevo.orden_id;
    if (!ordenAbierta) {
      const avisoPreparado = { ...nuevo, origen: origen as "orden"|"tecnico", titulo: nuevo.titulo || (origen === "tecnico" ? "Nueva reparación asignada" : "Nuevo mensaje") };
      setAviso(avisoPreparado);
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(avisoPreparado.titulo + " · Orden #" + nuevo.orden_id, { body: nuevo.texto });
      }
    }
  }, [avisar, pathname]);

  useEffect(() => {
    let activo = true;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let intervalo: ReturnType<typeof setInterval> | null = null;
    let ultimoChequeo = new Date().toISOString();

    const consultarNuevas = async (userId: string) => {
      const [ordenes, tecnicos] = await Promise.all([
        supabase.from("notificaciones_orden").select("id,usuario_id,orden_id,texto,created_at").eq("usuario_id", userId).gt("created_at", ultimoChequeo).order("created_at", { ascending: true }).limit(50),
        supabase.from("notificaciones_tecnico").select("id,tecnico_id,orden_id,titulo,mensaje,created_at").eq("tecnico_id", userId).gt("created_at", ultimoChequeo).order("created_at", { ascending: true }).limit(50)
      ]);
      if (!activo) return;
      if (ordenes.error) console.warn("No se pudieron consultar avisos de chat", ordenes.error.message);
      if (tecnicos.error) console.warn("No se pudieron consultar asignaciones", tecnicos.error.message);
      const filas = [
        ...(ordenes.data || []).map(f => ({ ...f, texto:f.texto, origen:"orden" as const })),
        ...(tecnicos.data || []).map(f => ({ id:f.id, usuario_id:userId, orden_id:f.orden_id, texto:f.mensaje, titulo:f.titulo, created_at:f.created_at, origen:"tecnico" as const }))
      ].sort((a,b) => a.created_at.localeCompare(b.created_at));
      for (const fila of filas) {
        procesarAviso(fila as AvisoChat, fila.origen);
        if (fila.created_at > ultimoChequeo) ultimoChequeo = new Date(new Date(fila.created_at).getTime() - 1000).toISOString();
      }
    };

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
          if (activo) {
            const nuevo = payload.new as AvisoChat;
            procesarAviso(nuevo, "orden");
            if (nuevo.created_at > ultimoChequeo) ultimoChequeo = new Date(new Date(nuevo.created_at).getTime() - 1000).toISOString();
          }
        })
        .on("postgres_changes", {
          event: "INSERT", schema: "public", table: "notificaciones_tecnico",
          filter: "tecnico_id=eq." + user.id
        }, (payload) => {
          if (activo) {
            const fila = payload.new as { id:number; orden_id:number; mensaje?:string; texto?:string };
            procesarAviso({
              id: fila.id,
              usuario_id: user.id,
              orden_id: fila.orden_id,
              texto: fila.mensaje || "Tenés una nueva reparación asignada.",
              titulo: (fila as any).titulo || "Nueva reparación asignada",
              created_at: new Date().toISOString(),
              origen: "tecnico"
            }, "tecnico");
          }
        })
        .subscribe((status) => {
          console.info("Estado de notificaciones en tiempo real:", status);
        });

      // Respaldo: consulta periódica para que los avisos lleguen incluso si
      // el canal Realtime se corta o el navegador pierde la conexión.
      intervalo = setInterval(() => void consultarNuevas(user.id), 8000);
    })();

    return () => {
      activo = false;
      if (intervalo) clearInterval(intervalo);
      if (canal) void supabase.removeChannel(canal);
    };
  }, [pathname, procesarAviso]);

  const cambiarSonido = async () => {
    if (!usuarioId) return;
    const nuevoEstado = !sonidoActivo;
    setSonidoActivo(nuevoEstado);
    window.localStorage.setItem("talleres-sonido-" + usuarioId, String(nuevoEstado));
    if (nuevoEstado) {
      // Crear/reanudar el contexto dentro del toque del usuario permite a
      // Safari autorizar el audio para las próximas notificaciones.
      await reproducirSonido();
      if ("Notification" in window && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch {}
      }
    }
  };

  const abrir = async () => {
    if (!aviso) return;
    if (aviso.origen === "tecnico") {
      await supabase.from("notificaciones_tecnico").update({ leida: true }).eq("id", aviso.id).eq("tecnico_id", aviso.usuario_id);
    } else {
      await supabase.from("notificaciones_orden").update({ leida: true }).eq("id", aviso.id).eq("usuario_id", aviso.usuario_id);
    }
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
          <p className="text-sm font-black text-gray-900">{aviso.origen === "tecnico" ? (aviso.titulo || "Nueva reparación asignada") : "Nuevo mensaje"} · Orden #{aviso.orden_id}</p>
          <p className="mt-1 text-xs leading-5 text-gray-600">{aviso.texto}</p>
          <button type="button" onClick={()=>void abrir()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#16a34a] px-3 py-2 text-xs font-bold text-white hover:bg-[#15803d]"><BellRing size={14}/> {aviso.origen === "tecnico" ? "Abrir reparación" : "Abrir conversación"}</button>
        </div>
        <button type="button" onClick={()=>setAviso(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"><X size={16}/></button>
      </div>
    </div>}
  </>;
}
