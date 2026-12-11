"use client";

import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wrench,
  Users,
  Smartphone,
  Package,
  DollarSign,
  FileText,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  ChevronRight,
  Menu,
  X,
  ClipboardCheck,
  WalletCards,
  UserRound,
  Boxes,
  Receipt,
  SlidersHorizontal,
  ShoppingCart,
  LogOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { normalizarRol, puedeAcceder, type RolUsuario } from "../lib/roles";
import DolarHoy from "../components/DolarHoy";

export default function Home() {
  const router = useRouter();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [rol, setRol] = useState<RolUsuario>("TECNICO");
  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [cargandoReparaciones, setCargandoReparaciones] = useState(true);
  const [notificacionesPendientes, setNotificacionesPendientes] = useState(0);
  const [notificacionesChat, setNotificacionesChat] = useState<any[]>([]);

  useEffect(() => {
    const cargarReparaciones = async () => {
      setCargandoReparaciones(true);
      const { data } = await supabase
        .from("ordenes_reparacion")
        .select("id,estado,falla_reportada,created_at,clientes(nombre),equipos(marca,modelo)")
        .order("created_at", { ascending: false });
      setOrdenes(data || []);
      setCargandoReparaciones(false);
    };
    cargarReparaciones();
  }, []);

  const normalizarEstado = (estado: string | null) =>
    String(estado || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const recibidos = ordenes.filter(o => normalizarEstado(o.estado) === "recibido").length;
  const enReparacion = ordenes.filter(o => ["diagnostico","presupuestado","esperando aprobacion","aprobado","en reparacion"].includes(normalizarEstado(o.estado))).length;
  const listos = ordenes.filter(o => ["listo para entregar","reparado"].includes(normalizarEstado(o.estado))).length;
  const entregados = ordenes.filter(o => normalizarEstado(o.estado) === "entregado").length;

  const [saludo, setSaludo] = useState("Buenos días");
  useEffect(() => { const actualizarSaludo = () => { const h = new Date().getHours(); setSaludo(h >= 5 && h < 12 ? "Buenos días" : h >= 12 && h < 19 ? "Buenas tardes" : "Buenas noches"); }; actualizarSaludo(); const id = window.setInterval(actualizarSaludo, 60000); return () => window.clearInterval(id); }, []);
  useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser(); if(!user)return; const {data}=await supabase.from("perfiles").select("rol,activo").eq("id",user.id).maybeSingle(); if(data?.activo===false){await supabase.auth.signOut();router.replace("/login");return;} const rolNormalizado=normalizarRol(data?.rol); if(rolNormalizado)setRol(rolNormalizado)})()},[router]);

  useEffect(() => {
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let activo = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!activo || !user) return;
      const actualizar = async () => {
        const [{ count: asignacionesCount, data: asignaciones }, { count: chatCount, data: avisos }] = await Promise.all([
          supabase.from("notificaciones_tecnico").select("id,orden_id,mensaje,titulo,created_at", { count: "exact" }).eq("tecnico_id", user.id).eq("leida", false).order("created_at", { ascending: false }).limit(8),
          supabase.from("notificaciones_orden").select("id,orden_id,texto,created_at,leida", { count: "exact" }).eq("usuario_id", user.id).eq("leida", false).order("created_at", { ascending: false }).limit(8)
        ]);
        if (activo) {
          setNotificacionesPendientes((asignacionesCount || 0) + (chatCount || 0));
          const listaAsignaciones = (asignaciones || []).map(a => ({ id:a.id, orden_id:a.orden_id, texto:a.mensaje, titulo:a.titulo, created_at:a.created_at, origen:"tecnico" }));
          const listaChat = (avisos || []).map(a => ({ ...a, origen:"orden" }));
          setNotificacionesChat([...listaAsignaciones, ...listaChat].sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,8));
        }
      };
      await actualizar();
      canal = supabase.channel("campana-usuario-" + user.id)
        .on("postgres_changes", { event: "*", schema: "public", table: "notificaciones_tecnico", filter: "tecnico_id=eq." + user.id }, actualizar)
        .on("postgres_changes", { event: "*", schema: "public", table: "notificaciones_orden", filter: "usuario_id=eq." + user.id }, actualizar)
        .subscribe();
    })();
    return () => { activo = false; if (canal) void supabase.removeChannel(canal); };
  }, []);

  const permitido=(ruta:string)=>puedeAcceder(rol,ruta);
  const irA = (ruta: string) => { if(!permitido(ruta)) return;
    setMenuAbierto(false);
    router.push(ruta);
  };

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-[#f4f7f5] text-[#17201b]">
      {/* MOBILE HEADER */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-gray-200/80 bg-white px-4 shadow-sm lg:hidden">
        <button
          type="button"
          onClick={() => irA("/")}
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#18a66b] text-xs font-black text-white shadow-sm">
            RR
          </div>

          <div className="text-left">
            <p className="text-sm font-black tracking-tight text-gray-950">
              RAFA
            </p>

            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-gray-400">
              Taller
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={cerrarSesion}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="rounded-xl p-2.5 text-red-600 transition hover:bg-red-50 active:scale-95"
          >
            <LogOut size={20} />
          </button>
          <button
            type="button"
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-label="Abrir menú"
            className="rounded-xl p-2.5 text-gray-700 transition hover:bg-gray-100 active:scale-95"
          >
            {menuAbierto ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-50 w-[260px]
            bg-[#101815] text-white
            shadow-2xl shadow-black/10
            transition-transform duration-200
            lg:sticky lg:top-0 lg:block lg:h-screen lg:translate-x-0
            ${menuAbierto ? "translate-x-0" : "-translate-x-full"}
          `}
        >
          {/* LOGO */}
          <div className="flex h-20 items-center border-b border-white/10 px-6">
            <button
              type="button"
              onClick={() => irA("/")}
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#18a66b] text-xs font-black text-white shadow-lg shadow-[#18a66b]/20">
                RR
              </div>

              <div className="text-left">
                <p className="text-lg font-black tracking-tight">
                  RAFA
                </p>

                <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/40">
                  Sistema Taller
                </p>
              </div>
            </button>
          </div>

          <div className="flex h-[calc(100vh-80px)] flex-col">
            {/* MENU */}
            <nav className="flex-1 overflow-y-auto px-4 py-6">
              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                Principal
              </p>

              <SidebarItem
                icon={<LayoutDashboard size={18} />}
                label="Panel de control"
                activo
                onClick={() => irA("/")}
              />

              <SidebarItem
                icon={<Wrench size={18} />}
                label="Reparaciones"
                onClick={() => irA("/reparaciones")}
              />

              <SidebarItem
                icon={<ClipboardCheck size={18} />}
                label="Mis reparaciones"
                onClick={() => irA("/mis-reparaciones")}
                visible={String(rol).toUpperCase() === "TECNICO"}
              />

              <SidebarItem
                icon={<Users size={18} />}
                label="Clientes"
                onClick={() => irA("/clientes")}
              />

              <SidebarItem
                icon={<Smartphone size={18} />}
                label="Equipos"
                onClick={() => irA("/equipos")}
              />

              <div className="my-6 border-t border-white/10" />

              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                Gestión
              </p>

              <SidebarItem
                icon={<Package size={18} />}
                label="Inventario"
                onClick={() => irA("/inventario")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <SidebarItem
                icon={<ShoppingCart size={18} />}
                label="Compras"
                onClick={() => irA("/compras")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <SidebarItem
                icon={<DollarSign size={18} />}
                label="Ventas"
                onClick={() => irA("/ventas")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <SidebarItem
                icon={<Package size={18} />}
                label="Stock de equipos"
                onClick={() => irA("/stock-equipos")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <SidebarItem
                icon={<Smartphone size={18} />}
                label="Ventas de equipos"
                onClick={() => irA("/ventas/equipos")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <SidebarItem
                icon={<FileText size={18} />}
                label="Presupuestos"
                onClick={() => irA("/presupuestos")}
                visible={String(rol).toUpperCase() !== "TECNICO"}
              />

              <SidebarItem
                icon={<BarChart3 size={18} />}
                label="Reportes"
                onClick={() => irA("/reportes")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />
              <SidebarItem
                icon={<DollarSign size={18} />}
                label="Facturación"
                onClick={() => irA("/facturacion")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />

              <div className="my-6 border-t border-white/10" />

              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                Sistema
              </p>

              <SidebarItem
                icon={<Settings size={18} />}
                label="Configuración"
                onClick={() => irA("/configuracion/usuarios")}
                visible={String(rol).toUpperCase()==="ADMIN"}
              />
            </nav>

            {/* USUARIO */}
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => { if (rol === "ADMIN") irA("/configuracion/usuarios"); }}
                className="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/5 p-3 text-left transition hover:bg-white/10"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18a66b] text-xs font-bold text-white">
                  T
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {String(rol).toUpperCase()==="ADMIN"?"Administrador":String(rol).toUpperCase()==="TECNICO"?"Técnico":"Recepción"}
                  </p>

                  <p className="truncate text-xs text-white/40">
                    {rol}
                  </p>
                </div>

                <Settings size={16} className="text-white/30" />
              </button>

              <button
                type="button"
                onClick={cerrarSesion}
                className="mt-3 flex w-full items-center gap-3 rounded-xl border border-red-400/10 bg-red-500/5 px-3 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
              >
                <LogOut size={17} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </aside>

        {/* OVERLAY MOBILE */}
        {menuAbierto && (
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMenuAbierto(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
          />
        )}

        {/* CONTENIDO */}
        <section className="min-w-0 flex-1">
          {/* TOP BAR */}
          <header className="hidden h-20 items-center justify-between border-b border-gray-200/80 bg-white px-8 lg:flex">
            <div>
              <p className="text-sm font-bold text-gray-950">
                Panel de control
              </p>

              <p className="mt-0.5 text-xs text-gray-400">
                Resumen general del taller
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* BUSCADOR */}
              <div className="flex h-10 w-80 items-center gap-2 rounded-xl border border-gray-200 bg-[#f7f9f8] px-3 transition focus-within:border-[#18a66b] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#18a66b]/10">
                <Search
                  size={17}
                  className="shrink-0 text-gray-400"
                />

                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && busqueda.trim()) {
                      irA("/reparaciones");
                    }
                  }}
                  placeholder="Buscar orden, cliente..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                />

                <span className="rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-400">
                  ⌘ K
                </span>
              </div>

              {/* NOTIFICACIONES */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificacionesAbiertas(!notificacionesAbiertas)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white transition hover:border-gray-300 hover:bg-gray-50 active:scale-95"
                >
                  <Bell size={18} />

                  {(notificacionesPendientes + notificacionesChat.length) > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">{(notificacionesPendientes + notificacionesChat.length) > 9 ? "9+" : notificacionesPendientes + notificacionesChat.length}</span>}
                </button>

                {notificacionesAbiertas && (
                  <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                    <div className="border-b border-gray-100 p-4">
                      <p className="text-sm font-bold">
                        Notificaciones
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Avisos del taller
                      </p>
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                      {notificacionesChat.length ? notificacionesChat.map((aviso) => (
                        <button key={aviso.id} type="button" onClick={async () => {
                          const uid = (await supabase.auth.getUser()).data.user?.id || "";
                          if (aviso.origen === "tecnico") {
                            await supabase.from("notificaciones_tecnico").update({ leida: true }).eq("id", aviso.id).eq("tecnico_id", uid);
                          } else {
                            await supabase.from("notificaciones_orden").update({ leida: true }).eq("id", aviso.id).eq("usuario_id", uid);
                          }
                          setNotificacionesAbiertas(false);
                          router.push("/reparaciones/" + aviso.orden_id);
                        }} className="block w-full border-b border-gray-100 px-4 py-3 text-left transition hover:bg-green-50">
                          <span className="block text-xs font-bold text-gray-800">{aviso.titulo || ("Orden #" + aviso.orden_id)}</span>
                          <span className="mt-1 block text-xs leading-5 text-gray-600">{aviso.texto}</span>
                          <span className="mt-1 block text-[10px] text-gray-400">{new Date(aviso.created_at).toLocaleString("es-AR")}</span>
                        </button>
                      )) : <div className="p-5 text-center">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100"><Bell size={18} className="text-gray-400"/></div>
                        <p className="mt-3 text-xs font-semibold text-gray-700">No tienes notificaciones nuevas</p>
                      </div>}
                    </div>
                  </div>
                )}
              </div>

              {/* USUARIO */}
              <button
                type="button"
                onClick={() => { if (rol === "ADMIN") irA("/configuracion/usuarios"); }}
                className="ml-2 flex items-center gap-3 border-l border-gray-200 pl-5 text-left"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#101815] text-xs font-bold text-white">
                  T
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Técnico
                  </p>

                  <p className="text-[11px] text-gray-400">
                    Administrador
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={cerrarSesion}
                className="ml-2 flex h-10 items-center gap-2 rounded-xl border border-red-100 px-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={16} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </header>

          {/* DASHBOARD */}
          <div className="mx-auto max-w-[1500px] p-5 md:p-8">
            {/* CABECERA */}
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#18a66b]">
                  Mi taller
                </p>

                <h1 className="text-3xl font-bold tracking-tight text-gray-950 md:text-4xl">
                  {saludo}
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                  Aquí tienes el resumen de la actividad de hoy.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <DolarHoy />
                <button
                type="button"
                onClick={() => irA("/reparaciones/nueva")}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#18a66b] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#18a66b]/20 transition hover:bg-[#148f5c] active:scale-[0.98]"
              >
                <Plus
                  size={18}
                  className="transition group-hover:rotate-90"
                />

                Nueva reparación
                </button>
              </div>
            </div>

            {/* METRICAS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                titulo="Recibidos"
                valor={String(recibidos)}
                descripcion="Esperando diagnóstico"
                icon={<ClipboardCheck size={20} />}
                iconClass="bg-blue-50 text-blue-600"
                onClick={() => irA("/reparaciones")}
              />

              <MetricCard
                titulo="En reparación"
                valor={String(enReparacion)}
                descripcion="Trabajos activos"
                icon={<Wrench size={20} />}
                iconClass="bg-purple-50 text-purple-600"
                onClick={() => irA("/reparaciones")}
              />

              <MetricCard
                titulo="Listos"
                valor={String(listos)}
                descripcion="Esperando entrega"
                icon={<CheckCircle2 size={20} />}
                iconClass="bg-emerald-50 text-emerald-600"
                onClick={() => irA("/reparaciones")}
              />

              <MetricCard
                titulo="Entregas"
                valor={String(entregados)}
                descripcion="Equipos entregados"
                icon={<WalletCards size={20} />}
                iconClass="bg-orange-50 text-orange-600"
                onClick={() => irA("/reparaciones")}
              />
            </div>

            {/* PRINCIPAL */}
            <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
              {/* REPARACIONES */}
              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-gray-950">
                        Reparaciones recientes
                      </h2>

                      <span className="rounded-full bg-[#e9f8f1] px-2 py-0.5 text-[10px] font-bold text-[#148f5c]">
                        {ordenes.length}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-gray-400">
                      Últimas órdenes registradas
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => irA("/reparaciones")}
                    className="group inline-flex items-center gap-1 text-sm font-semibold text-gray-600 transition hover:text-[#18a66b]"
                  >
                    Ver todas

                    <ChevronRight
                      size={16}
                      className="transition group-hover:translate-x-0.5"
                    />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px]">
                    <thead>
                      <tr className="border-b border-gray-100 bg-[#fafbfb] text-left">
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Orden
                        </th>

                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Equipo
                        </th>

                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Problema
                        </th>

                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Estado
                        </th>

                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Fecha
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {ordenes.slice(0, 8).map((orden: any) => {
                        const cliente = Array.isArray(orden.clientes) ? orden.clientes[0] : orden.clientes;
                        const equipo = Array.isArray(orden.equipos) ? orden.equipos[0] : orden.equipos;
                        return (
                          <tr key={orden.id} onClick={() => router.push(`/reparaciones/${orden.id}`)} className="cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50">
                            <td className="px-5 py-4 text-sm font-bold">#{orden.id}</td>
                            <td className="px-5 py-4 text-sm font-semibold">{[equipo?.marca, equipo?.modelo].filter(Boolean).join(" ") || "Sin equipo"}</td>
                            <td className="max-w-[280px] truncate px-5 py-4 text-sm text-gray-500">{orden.falla_reportada || "Sin diagnóstico registrado"}</td>
                            <td className="px-5 py-4"><span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-normal whitespace-nowrap ${estadoBadge(orden.estado)}`}>{estadoLabel(orden.estado)}</span></td>
                            <td className="px-5 py-4 text-sm text-gray-500">{orden.created_at ? new Date(orden.created_at).toLocaleDateString("es-AR") : "-"}</td>
                          </tr>
                        );
                      })}
                      {!cargandoReparaciones && ordenes.length === 0 && (
                        <tr><td colSpan={5} className="px-5 py-16 text-center text-sm text-gray-400">No hay reparaciones todavía.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ACTIVIDAD */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-gray-950">
                        Actividad reciente
                      </h2>

                      <p className="mt-1 text-xs text-gray-400">
                        Últimos movimientos
                      </p>
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100">
                      <Clock3
                        size={17}
                        className="text-gray-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
                      <Clock3
                        size={21}
                        className="text-gray-400"
                      />
                    </div>

                    <p className="mt-4 text-sm font-semibold text-gray-800">
                      Sin actividad
                    </p>

                    <p className="mt-1 max-w-[240px] text-xs leading-5 text-gray-400">
                      Los movimientos del taller aparecerán aquí automáticamente.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ACCIONES RAPIDAS */}
            <div className="mt-8">
              <div className="mb-4">
                <h2 className="text-base font-bold text-gray-950">
                  Acciones rápidas
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Accede rápidamente a las funciones más utilizadas.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <QuickAction
                  icon={<Wrench size={20} />}
                  titulo="Nueva reparación"
                  descripcion="Recibir un iPhone"
                  onClick={() =>
                    irA("/reparaciones/nueva")
                  }
                />

                <QuickAction
                  icon={<UserRound size={20} />}
                  titulo="Nuevo cliente"
                  descripcion="Registrar cliente"
                  onClick={() => irA("/clientes")}
                />

                <QuickAction
                  icon={<Boxes size={20} />}
                  titulo="Agregar repuesto"
                  descripcion="Actualizar inventario"
                  onClick={() => irA("/inventario")}
                />

                <QuickAction
                  icon={<Receipt size={20} />}
                  titulo="Nuevo presupuesto"
                  descripcion="Crear presupuesto"
                  onClick={() => irA("/presupuestos")}
                />
              </div>
            </div>

            {/* RESUMEN */}
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {/* ESTADOS */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-gray-950">
                      Estado de reparaciones
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      Distribución de órdenes
                    </p>
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e9f8f1]">
                    <BarChart3
                      size={18}
                      className="text-[#18a66b]"
                    />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <StatusBarCompact nombre="Recibidos" cantidad={String(recibidos)} icon={<ClipboardCheck size={14} />} className="bg-blue-500" />
                  <StatusBarCompact nombre="Diagnóstico" cantidad={String(ordenes.filter(o=>normalizarEstado(o.estado)==="diagnostico").length)} icon={<Search size={14} />} className="bg-yellow-500" />
                  <StatusBarCompact nombre="En reparación" cantidad={String(enReparacion)} icon={<Wrench size={14} />} className="bg-purple-500" />
                  <StatusBarCompact nombre="Listos" cantidad={String(listos)} icon={<CheckCircle2 size={14} />} className="bg-[#18a66b]" />
                </div>
              </div>

              {/* RESUMEN DEL TALLER */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-gray-950">
                      Resumen del taller
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      Información general
                    </p>
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100">
                    <SlidersHorizontal
                      size={18}
                      className="text-gray-500"
                    />
                  </div>
                </div>

                <div className="mt-5 divide-y divide-gray-100">
                  <SummaryItem
                    titulo="Clientes registrados"
                    valor="0"
                    icon={<Users size={16} />}
                  />

                  <SummaryItem
                    titulo="Equipos registrados"
                    valor="0"
                    icon={<Smartphone size={16} />}
                  />

                  <SummaryItem
                    titulo="Reparaciones este mes"
                    valor="0"
                    icon={<Wrench size={16} />}
                  />

                  <SummaryItem
                    titulo="Ingresos del mes"
                    valor="$0"
                    icon={<DollarSign size={16} />}
                  />
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="py-8 text-center">
              <p className="text-[11px] font-medium text-gray-400">
                RAFA
              </p>

              <p className="mt-1 text-[10px] text-gray-300">
                Sistema de gestión de reparaciones
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/* =====================================================
   SIDEBAR ITEM
===================================================== */

function SidebarItem({
  icon,
  label,
  activo = false,
  onClick,
  visible = true,
}: {
  icon: React.ReactNode;
  label: string;
  activo?: boolean;
  onClick?: () => void;
  visible?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`
        group mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150
        ${
          activo
            ? "bg-[#18a66b] font-semibold text-white shadow-lg shadow-[#18a66b]/10"
            : onClick
            ? "font-medium text-white/55 hover:bg-white/5 hover:text-white"
            : "cursor-default font-medium text-white/25"
        }
      `}
    >
      <span
        className={`
          transition-transform duration-150
          ${!activo && onClick ? "group-hover:scale-110" : ""}
        `}
      >
        {icon}
      </span>

      <span>{label}</span>

      {!activo && onClick && (
        <ChevronRight
          size={14}
          className="ml-auto opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-50"
        />
      )}
    </button>
  );
}

/* =====================================================
   METRIC CARD
===================================================== */

function MetricCard({
  titulo,
  valor,
  descripcion,
  icon,
  iconClass,
  onClick,
}: {
  titulo: string;
  valor: string;
  descripcion: string;
  icon: React.ReactNode;
  iconClass: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md active:scale-[0.98]"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400">
            {titulo}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-950">
            {valor}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            {descripcion}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass} transition-transform duration-200 group-hover:scale-105`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-gray-300 transition group-hover:text-[#18a66b]">
        Ver reparaciones

        <ArrowUpRight
          size={12}
          className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </div>
    </button>
  );
}

/* =====================================================
   QUICK ACTION
===================================================== */

function QuickAction({
  icon,
  titulo,
  descripcion,
  onClick,
}: {
  icon: React.ReactNode;
  titulo: string;
  descripcion: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#bcebd5] hover:shadow-md active:scale-95"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e9f8f1] text-[#18a66b] transition-all duration-200 group-hover:bg-[#18a66b] group-hover:text-white">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-sm font-bold text-gray-900">
          {titulo}
        </p>

        <p className="mt-0.5 text-xs text-gray-400">
          {descripcion}
        </p>
      </div>

      <ChevronRight
        size={16}
        className="ml-auto text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#18a66b]"
      />
    </button>
  );
}

/* =====================================================
   STATUS BAR
===================================================== */

function StatusBar({
  nombre,
  cantidad,
  icon,
  className,
}: {
  nombre: string;
  cantidad: string;
  icon: React.ReactNode;
  className: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-lg text-white ${className}`}
          >
            {icon}
          </span>

          <span className="text-xs font-medium text-gray-600">
            {nombre}
          </span>
        </div>

        <span className="text-xs font-bold text-gray-900">
          {cantidad}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full w-0 rounded-full ${className}`}
        />
      </div>
    </div>
  );
}

function estadoBadge(estado:string) {
  const e=(estado || "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim();
  if(e==="entregado") return "border-slate-200 bg-slate-50 text-slate-600";
  if(e==="en reparacion") return "border-violet-200 bg-violet-50 text-violet-700";
  if(e==="listo para entregar") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if(e==="diagnostico") return "border-amber-200 bg-amber-50 text-amber-700";
  if(e==="presupuestado" || e==="esperando aprobacion") return "border-blue-200 bg-blue-50 text-blue-700";
  if(e==="aprobado") return "border-indigo-200 bg-indigo-50 text-indigo-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function estadoLabel(estado:string) {
  const e=(estado || "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim();
  const labels:Record<string,string> = {
    "en reparacion":"En reparación",
    "listo para entregar":"Listo para entregar",
    "esperando aprobacion":"Esperando aprobación",
    "diagnostico":"Diagnóstico",
    "presupuestado":"Presupuestado",
    "aprobado":"Aprobado",
    "entregado":"Entregado",
    "recibido":"Recibido",
  };
  return labels[e] || estado || "Sin estado";
}
function StatusBarCompact({nombre,cantidad,icon,className}:{nombre:string;cantidad:string;icon:React.ReactNode;className:string}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-[#fafbfb] px-3.5 py-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white ${className}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-gray-600">{nombre}</p>
        <p className="mt-0.5 text-lg font-bold leading-none text-gray-950">{cantidad}</p>
      </div>
    </div>
  );
}

/* =====================================================
   SUMMARY ITEM
===================================================== */

function SummaryItem({
  titulo,
  valor,
  icon,
}: {
  titulo: string;
  valor: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
          {icon}
        </div>

        <span className="text-sm text-gray-500">
          {titulo}
        </span>
      </div>

      <span className="text-sm font-bold text-gray-950">
        {valor}
      </span>
    </div>
  );
}