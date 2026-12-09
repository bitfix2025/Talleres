"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, CheckCheck, Clock3, RefreshCw, Smartphone, UserRound, Wrench } from "lucide-react";
import { supabase } from "../../lib/supabase";

type Orden = {
  id: number; estado: string | null; falla_reportada: string | null; created_at: string | null;
  clientes: { nombre: string | null; telefono: string | null } | { nombre: string | null; telefono: string | null }[] | null;
  equipos: { marca: string | null; modelo: string | null; imei: string | null } | { marca: string | null; modelo: string | null; imei: string | null }[] | null;
};
type Aviso = { id: number; orden_id: number; titulo: string; mensaje: string; leida: boolean; created_at: string };

const relacion = <T,>(v: T | T[] | null) => Array.isArray(v) ? v[0] || null : v;
const normalizar = (v: string | null) => String(v || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const fecha = (v: string | null) => v ? new Date(v).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "—";

export default function MisReparacionesPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [ordenes, setOrdenes] = useState<Orden[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [avisoNuevo, setAvisoNuevo] = useState("");

  const cargar = useCallback(async (uid?: string) => {
    setCargando(true);
    setError("");
    const id = uid || userId;
    if (!id) { setCargando(false); return; }
    const [o, n] = await Promise.all([
      supabase.from("ordenes_reparacion")
        .select("id,estado,falla_reportada,created_at,clientes(nombre,telefono),equipos(marca,modelo,imei)")
        .eq("tecnico_id", id).order("created_at", { ascending: false }),
      supabase.from("notificaciones_tecnico")
        .select("id,orden_id,titulo,mensaje,leida,created_at")
        .eq("tecnico_id", id).order("created_at", { ascending: false }).limit(20)
    ]);
    if (o.error) setError(o.error.message);
    else setOrdenes((o.data || []) as unknown as Orden[]);
    if (n.error) {
      if (!n.error.message.toLowerCase().includes("notificaciones_tecnico")) setError(n.error.message);
    } else setAvisos((n.data || []) as Aviso[]);
    setCargando(false);
  }, [userId]);

  useEffect(() => {
    let activo = true;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!activo) return;
      if (authError || !user) { setError("No hay una sesión válida."); setCargando(false); return; }
      const { data: perfil, error: perfilError } = await supabase.from("perfiles").select("rol,activo").eq("id", user.id).maybeSingle();
      if (!activo) return;
      if (perfilError || !perfil || perfil.activo !== true || String(perfil.rol).toUpperCase() !== "TECNICO") {
        setError("Esta sección es exclusiva para técnicos activos."); setCargando(false); return;
      }
      setUserId(user.id);
      await cargar(user.id);
      if (!activo) return;
      canal = supabase.channel("notificaciones-tecnico-" + user.id)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notificaciones_tecnico", filter: "tecnico_id=eq." + user.id }, (payload) => {
          const nuevo = payload.new as Aviso;
          setAvisos((actuales) => [nuevo, ...actuales.filter(a => a.id !== nuevo.id)].slice(0, 20));
          setAvisoNuevo(nuevo.mensaje || "Tenés una nueva reparación asignada.");
          if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
            new Notification(nuevo.titulo || "Talleres", { body: nuevo.mensaje });
          }
          void cargar(user.id);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "ordenes_reparacion", filter: "tecnico_id=eq." + user.id }, () => { void cargar(user.id); })
        .subscribe();
    })();
    return () => { activo = false; if (canal) void supabase.removeChannel(canal); };
  }, [cargar]);

  const noLeidas = avisos.filter(a => !a.leida).length;
  const activas = useMemo(() => ordenes.filter(o => !["ENTREGADO", "CANCELADO"].includes(normalizar(o.estado))), [ordenes]);
  const marcarLeida = async (id: number) => {
    const { error: e } = await supabase.from("notificaciones_tecnico").update({ leida: true }).eq("id", id);
    if (!e) setAvisos(xs => xs.map(a => a.id === id ? { ...a, leida: true } : a));
  };
  const abrirOrden = async (id: number, aviso?: Aviso) => {
    if (aviso && !aviso.leida) await marcarLeida(aviso.id);
    router.push("/reparaciones/" + id);
  };

  return <main className="min-h-screen bg-[#f4f7f5] p-4 text-gray-900 md:p-8">
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><button onClick={() => router.push("/")} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-green-700"><ArrowLeft size={17}/> Inicio</button><p className="text-xs font-black uppercase tracking-[.18em] text-green-700">Área de trabajo</p><h1 className="mt-1 text-3xl font-black">Mis reparaciones</h1><p className="mt-1 text-sm text-gray-500">Órdenes asignadas a tu usuario.</p></div>
        <button onClick={() => void cargar()} disabled={cargando} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold shadow-sm disabled:opacity-50"><RefreshCw size={16} className={cargando ? "animate-spin" : ""}/> Actualizar</button>
      </div>

      {avisoNuevo && <div className="mb-5 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-900"><Bell size={19} className="mt-0.5 shrink-0"/><div className="flex-1"><b>Nueva asignación</b><p className="mt-1">{avisoNuevo}</p></div><button onClick={() => setAvisoNuevo("")} className="text-xs font-bold">Cerrar</button></div>}
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-xs font-bold text-gray-500">Asignadas</p><p className="mt-2 text-3xl font-black">{ordenes.length}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-xs font-bold text-gray-500">Activas</p><p className="mt-2 text-3xl font-black">{activas.length}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-xs font-bold text-gray-500">Avisos sin leer</p><p className="mt-2 text-3xl font-black">{noLeidas}</p></div>
      </div>

      <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="font-black">Notificaciones</h2><p className="mt-1 text-xs text-gray-500">Avisos en tiempo real cuando te asignan una reparación.</p></div><span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">{noLeidas} nuevas</span></div>
        {avisos.length ? <div className="divide-y divide-gray-100">{avisos.map(a => <button key={a.id} onClick={() => void abrirOrden(a.orden_id, a)} className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-gray-50 ${a.leida ? "opacity-65" : "bg-green-50/60"}`}><span className="mt-0.5 rounded-lg bg-green-100 p-2 text-green-700"><Bell size={16}/></span><span className="min-w-0 flex-1"><b className="block text-sm">{a.titulo}</b><span className="mt-1 block text-xs text-gray-600">{a.mensaje}</span><span className="mt-1 block text-[11px] text-gray-400">{fecha(a.created_at)}</span></span>{!a.leida && <span className="mt-2 h-2 w-2 rounded-full bg-green-600"/>}</button>)}</div> : <p className="py-6 text-center text-sm text-gray-400">Todavía no tenés notificaciones.</p>}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="font-black">Órdenes asignadas</h2><p className="mt-1 text-xs text-gray-500">Seleccioná una orden para abrir el diagnóstico y el trabajo técnico.</p></div><Wrench className="text-green-700"/></div>
        {cargando ? <p className="py-10 text-center text-sm text-gray-400">Cargando reparaciones...</p> : ordenes.length ? <div className="grid gap-3 md:grid-cols-2">{ordenes.map(o => { const c = relacion(o.clientes); const e = relacion(o.equipos); return <button key={o.id} onClick={() => void abrirOrden(o.id)} className="rounded-2xl border border-gray-200 p-4 text-left transition hover:border-green-300 hover:shadow-sm"><div className="flex items-start justify-between gap-3"><span className="text-xs font-black text-gray-400">ORDEN #{o.id}</span><span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-bold">{o.estado || "Sin estado"}</span></div><div className="mt-3 flex items-center gap-2"><Smartphone size={17} className="text-green-700"/><b>{[e?.marca,e?.modelo].filter(Boolean).join(" ") || "Equipo sin identificar"}</b></div><p className="mt-2 flex items-center gap-2 text-xs text-gray-500"><UserRound size={14}/>{c?.nombre || "Cliente"}</p><p className="mt-2 text-sm text-gray-700">{o.falla_reportada || "Sin falla informada"}</p><p className="mt-3 flex items-center gap-2 text-[11px] text-gray-400"><Clock3 size={13}/>{fecha(o.created_at)}</p></button>; })}</div> : <div className="py-12 text-center"><Wrench className="mx-auto text-gray-300" size={30}/><p className="mt-3 font-bold text-gray-600">Todavía no tenés reparaciones asignadas.</p><p className="mt-1 text-xs text-gray-400">Cuando recepción te asigne una orden, aparecerá acá.</p></div>}
      </section>
    </div>
  </main>;
}
