"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Search, Smartphone, Package, Loader2, CheckCircle2, ImagePlus, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

const TALLER_ID = 1;
type Equipo = {
  id:number; nombre:string; marca:string|null; modelo:string|null; descripcion:string|null;
  costo:number; precio:number; stock_actual:number; imei:string|null; numero_serie:string|null;
  salud_bateria:number|null; condicion_equipo:string|null; estado_fisico:string|null; garantia_dias:number|null; fotos:string[]|null;
};
const money=(n:number)=>new Intl.NumberFormat("es-AR",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(Number(n)||0);
const empty={marca:"Apple",modelo:"",capacidad:"",imei:"",serie:"",bateria:"",condicion:"USADO",estado:"A",costo:"",precio:"",garantia:"60",cantidad:"1"};
export default function StockEquiposPage(){
 const router=useRouter();
 const [items,setItems]=useState<Equipo[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [show,setShow]=useState(false);
 const [q,setQ]=useState("");
 const [form,setForm]=useState(empty);\n const [fotos,setFotos]=useState<File[]>([]);
 const [error,setError]=useState("");
 const [ok,setOk]=useState("");
 const cargar=async()=>{
  setLoading(true);
  const {data,error}=await supabase.from("productos").select("id,nombre,marca,modelo,descripcion,costo,precio,stock_actual,imei,numero_serie,salud_bateria,condicion_equipo,estado_fisico,garantia_dias").eq("taller_id",TALLER_ID).eq("categoria","Equipos").eq("activo",true).order("created_at",{ascending:false});
  if(error)setError(error.message);
  setItems((data||[]) as Equipo[]);setLoading(false);
 };
 useEffect(()=>{void cargar()},[]);
 const filtrados=useMemo(()=>{const s=q.trim().toLowerCase();return items.filter(x=>!s||(x.nombre+" "+(x.imei||"")+" "+(x.numero_serie||"")).toLowerCase().includes(s))},[items,q]);
 const unidades=items.reduce((a,x)=>a+x.stock_actual,0);
 const guardar=async(e:FormEvent)=>{
  e.preventDefault();setError("");setOk("");
  if(!form.modelo.trim()){setError("Ingresá el modelo del equipo.");return}
  if(form.imei.trim()&&items.some(x=>x.imei===form.imei.trim())){setError("Ya existe un equipo con ese IMEI.");return}
  const cantidad=Math.max(1,Number(form.cantidad)||1),costo=Math.max(0,Number(form.costo)||0),precio=Math.max(0,Number(form.precio)||0);
  setSaving(true);
  const nombre=form.modelo.trim()+(form.capacidad.trim()?" "+form.capacidad.trim():"");
  const {data,error}=await supabase.from("productos").insert({
   taller_id:TALLER_ID,nombre,categoria:"Equipos",marca:form.marca.trim()||"Apple",modelo:form.modelo.trim(),
   descripcion:form.capacidad.trim()||null,costo,precio,stock_actual:cantidad,stock_minimo:0,activo:true,
   imei:form.imei.trim()||null,numero_serie:form.serie.trim()||null,
   salud_bateria:form.bateria?Number(form.bateria):null,condicion_equipo:form.condicion,
   estado_fisico:form.estado,garantia_dias:Math.max(0,Number(form.garantia)||0)
  }).select("id").single();
  if(error){setError(error.message);setSaving(false);return}
  let urls:string[]=[];let fotoAviso="";\n  if(fotos.length){\n   for(let i=0;i<fotos.length;i++){\n    const file=fotos[i];const ext=file.name.split(".").pop()?.toLowerCase()||"jpg";\n    const path=`${TALLER_ID}/${data.id}/${Date.now()}-${i}.${ext}`;\n    const {error:uploadError}=await supabase.storage.from("fotos-equipos").upload(path,file,{upsert:false,contentType:file.type||"image/jpeg"});\n    if(uploadError){fotoAviso="El equipo se guardó, pero una o más fotos no pudieron subirse: "+uploadError.message;continue}\n    const {data:publicData}=supabase.storage.from("fotos-equipos").getPublicUrl(path);urls.push(publicData.publicUrl);\n   }\n   const {error:fotoError}=await supabase.from("productos").update({fotos:urls}).eq("id",data.id).eq("taller_id",TALLER_ID);\n   if(fotoError){fotoAviso="El equipo se guardó, pero no se pudieron asociar las fotos: "+fotoError.message}\n  }\n  const {error:stockError}=await supabase.from("movimientos_stock").insert({taller_id:TALLER_ID,producto_id:data.id,tipo:"ENTRADA",cantidad,motivo:"Ingreso de equipo",referencia_tipo:"PRODUCTO",referencia_id:data.id,costo_unitario:costo});
  if(stockError){setError("Equipo creado, pero falló el movimiento de stock: "+stockError.message)}
  else if(fotoAviso)setError(fotoAviso);\n  else setOk("Equipo agregado correctamente.");
  setForm(empty);setFotos([]);setShow(false);await cargar();setSaving(false);
 };
 return <main className="min-h-screen bg-[#f4f7f5] p-4 md:p-8"><div className="mx-auto max-w-6xl">
  <button onClick={()=>router.push("/")} className="mb-5 flex items-center gap-2 text-sm font-bold text-gray-500"><ArrowLeft size={17}/> Panel</button>
  <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl bg-[#101815] p-6 text-white md:flex-row md:items-center">
   <div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#18a66b]"><Smartphone size={27}/></div><div><p className="text-xs font-bold uppercase tracking-widest text-white/50">Gestión independiente</p><h1 className="text-2xl font-black">Stock de equipos</h1><p className="mt-1 text-sm text-white/60">Administrá equipos nuevos y usados por separado de los repuestos.</p></div></div>
   <button onClick={()=>{setError("");setShow(true)}} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#18a66b] px-5 py-3 text-sm font-black"><Plus size={18}/> Agregar equipo</button>
  </div>
  {error&&<div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
  {ok&&<div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700"><CheckCircle2 size={17}/>{ok}</div>}
  <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border bg-white p-5"><p className="text-xs font-bold text-gray-400">MODELOS REGISTRADOS</p><p className="mt-2 text-3xl font-black">{items.length}</p></div><div className="rounded-2xl border bg-white p-5"><p className="text-xs font-bold text-gray-400">UNIDADES DISPONIBLES</p><p className="mt-2 text-3xl font-black">{unidades}</p></div><div className="rounded-2xl border bg-white p-5"><p className="text-xs font-bold text-gray-400">VALOR DE COSTO</p><p className="mt-2 text-3xl font-black">{money(items.reduce((a,x)=>a+x.stock_actual*x.costo,0))}</p></div></div>
  <section className="rounded-2xl border bg-white p-4 shadow-sm"><div className="relative mb-4"><Search className="absolute left-3 top-3 text-gray-400" size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar modelo, IMEI o serie..." className="h-11 w-full rounded-xl border pl-10 pr-3"/></div>
   {loading?<p className="p-8 text-center text-sm text-gray-500">Cargando equipos...</p>:filtrados.length===0?<div className="p-10 text-center"><Package className="mx-auto text-gray-300" size={34}/><p className="mt-3 font-bold text-gray-700">Todavía no hay equipos cargados</p><p className="mt-1 text-sm text-gray-400">Agregá tu primer equipo para comenzar.</p></div>:<div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-gray-400"><th className="p-3">Equipo</th><th className="p-3">IMEI / Serie</th><th className="p-3">Batería</th><th className="p-3">Condición</th><th className="p-3">Stock</th><th className="p-3">Costo</th><th className="p-3">Precio</th></tr></thead><tbody>{filtrados.map(x=><tr key={x.id} className="border-b last:border-0"><td className="p-3"><b>{x.marca||"Apple"} {x.modelo||x.nombre}</b><p className="text-xs text-gray-400">{x.descripcion||"Capacidad no indicada"} · Garantía {x.garantia_dias||0} días</p></td><td className="p-3 text-xs">{x.imei||"—"}<p className="text-gray-400">{x.numero_serie||"—"}</p></td><td className="p-3">{x.salud_bateria!=null?x.salud_bateria+"%":"—"}</td><td className="p-3">{x.condicion_equipo||"—"} · {x.estado_fisico||"—"}</td><td className="p-3 font-bold">{x.stock_actual}</td><td className="p-3">{money(x.costo)}</td><td className="p-3 font-bold text-[#148f5c]">{money(x.precio)}</td></tr>)}</tbody></table></div>}
  </section>
  {show&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"><form onSubmit={guardar} className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-7"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-[#18a66b]">Nuevo ingreso</p><h2 className="text-xl font-black">Agregar equipo</h2></div><button type="button" onClick={()=>setShow(false)} className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100">Cerrar</button></div>
   <div className="grid gap-4 sm:grid-cols-2">
    <Field label="Marca" value={form.marca} onChange={v=>setForm({...form,marca:v})}/><Field label="Modelo *" value={form.modelo} onChange={v=>setForm({...form,modelo:v})} placeholder="iPhone 15 Pro Max"/>
    <Field label="Capacidad" value={form.capacidad} onChange={v=>setForm({...form,capacidad:v})} placeholder="256 GB"/><Field label="IMEI" value={form.imei} onChange={v=>setForm({...form,imei:v})}/>
    <Field label="Número de serie" value={form.serie} onChange={v=>setForm({...form,serie:v})}/><Field label="Salud de batería (%)" type="number" min="0" max="100" value={form.bateria} onChange={v=>setForm({...form,bateria:v})}/>
    <Select label="Condición" value={form.condicion} onChange={v=>setForm({...form,condicion:v})} options={["USADO","NUEVO"]}/><Select label="Estado físico" value={form.estado} onChange={v=>setForm({...form,estado:v})} options={["A","B","OUTLET"]}/>
    <Field label="Costo (USD)" type="number" min="0" step="0.01" value={form.costo} onChange={v=>setForm({...form,costo:v})}/><Field label="Precio de venta (USD)" type="number" min="0" step="0.01" value={form.precio} onChange={v=>setForm({...form,precio:v})}/>
    <Field label="Garantía (días)" type="number" min="0" value={form.garantia} onChange={v=>setForm({...form,garantia:v})}/><Field label="Cantidad" type="number" min="1" value={form.cantidad} onChange={v=>setForm({...form,cantidad:v})}/>\n    <div className="sm:col-span-2"><label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-[#f8fcfa] p-5 text-center hover:border-[#18a66b]"><ImagePlus size={25} className="text-[#18a66b]"/><span className="mt-2 text-sm font-black text-gray-700">Agregar fotos del estado del equipo</span><span className="mt-1 text-xs text-gray-400">Podés seleccionar varias imágenes</span><input type="file" accept="image/*" multiple className="hidden" onChange={e=>setFotos(Array.from(e.target.files||[]).slice(0,8))}/></label>{fotos.length>0&&<div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{fotos.map((f,i)=><div key={i} className="relative"><img src={URL.createObjectURL(f)} alt={`Foto ${i+1}`} className="h-24 w-full rounded-xl object-cover"/><button type="button" onClick={()=>setFotos(xs=>xs.filter((_,j)=>j!==i))} className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white"><X size={13}/></button></div>)}</div>}</div>
   </div><div className="mt-6 flex justify-end gap-2 border-t pt-4"><button type="button" onClick={()=>setShow(false)} className="rounded-xl px-4 py-2 text-sm font-bold text-gray-500">Cancelar</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#18a66b] px-5 py-3 text-sm font-black text-white disabled:opacity-60">{saving&&<Loader2 size={16} className="animate-spin"/>}Guardar equipo</button></div>
  </form></div>}
 </div></main>
}
function Field({label,value,onChange,type="text",min,max,step,placeholder}:{label:string;value:string;onChange:(v:string)=>void;type?:string;min?:string;max?:string;step?:string;placeholder?:string}){return <label className="block text-xs font-bold text-gray-600">{label}<input type={type} min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 bg-[#f8faf9] px-3 text-sm font-normal outline-none focus:border-[#18a66b]"/></label>}
function Select({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:string[]}){return <label className="block text-xs font-bold text-gray-600">{label}<select value={value} onChange={e=>onChange(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 bg-[#f8faf9] px-3 text-sm font-normal">{options.map(x=><option key={x}>{x}</option>)}</select></label>}
