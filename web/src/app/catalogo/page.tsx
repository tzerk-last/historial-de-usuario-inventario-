"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado, PuntoColor } from "@/components/ui";
import { guardarColor, guardarReferencia, guardarTalla } from "@/lib/db";
import { dinero } from "@/lib/format";
import type { Referencia } from "@/lib/types";

function Catalogo() {
  const { db, usuario } = useApp();
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [edit, setEdit] = useState<Partial<Referencia> | null>(null);
  const [color, setColor] = useState({ nombre: "", hex: "#2563eb" });
  const [talla, setTalla] = useState("");

  const run = (fn: () => void, ok: string) => {
    try {
      fn();
      setMsg({ ok: true, txt: ok });
      return true;
    } catch (e) {
      setMsg({ ok: false, txt: (e as Error).message });
      return false;
    }
  };

  return (
    <div className="space-y-5">
      <Encabezado
        titulo="Catálogo"
        volver="/mas/"
        accion={
          <button className="btn-primario" onClick={() => setEdit({ codigo: "", nombre: "", precio: 0 })}>
            <Plus className="size-5" /> Referencia
          </button>
        }
      />
      {msg && <Aviso tipo={msg.ok ? "ok" : "error"}>{msg.txt}</Aviso>}

      {edit && (
        <div className="tarjeta space-y-3 p-4">
          <p className="font-semibold">{edit.id ? "Editar referencia" : "Nueva referencia"}</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="etiqueta">Código</label>
              <input className="campo font-mono uppercase" value={edit.codigo ?? ""} onChange={(e) => setEdit({ ...edit, codigo: e.target.value })} placeholder="REF-1003" />
            </div>
            <div>
              <label className="etiqueta">Precio unitario</label>
              <input className="campo" type="number" inputMode="numeric" value={edit.precio || ""} onChange={(e) => setEdit({ ...edit, precio: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <div>
            <label className="etiqueta">Nombre</label>
            <input className="campo" value={edit.nombre ?? ""} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} placeholder="Camiseta oversize" />
          </div>
          {edit.id && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-5 accent-[#0f5c4d]" checked={edit.activo ?? true} onChange={(e) => setEdit({ ...edit, activo: e.target.checked })} />
              Activa (disponible para producción)
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secundario" onClick={() => setEdit(null)}>
              Cancelar
            </button>
            <button
              className="btn-primario"
              onClick={() =>
                run(() => guardarReferencia(usuario.id, edit as Referencia), "Referencia guardada.") && setEdit(null)
              }
            >
              Guardar
            </button>
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta/50">Referencias</h2>
        <ul className="tarjeta divide-y divide-linea overflow-hidden">
          {db.referencias.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-semibold text-tinta/50">
                  {r.codigo} {!r.activo && <span className="ml-1 rounded bg-stone-200 px-1.5 text-[10px] text-stone-700">INACTIVA</span>}
                </p>
                <p className="truncate font-semibold">{r.nombre}</p>
              </div>
              <span className="font-semibold tabular-nums">{dinero(r.precio)}</span>
              <button className="grid size-10 place-items-center rounded-full hover:bg-papel" onClick={() => setEdit(r)} aria-label="Editar">
                <Pencil className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta/50">Colores</h2>
        <div className="tarjeta space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {db.colores.map((c) => (
              <span key={c.id} className="flex items-center gap-2 rounded-full bg-papel px-3 py-1.5 text-sm">
                <PuntoColor hex={c.hex} /> {c.nombre}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input type="color" className="h-12 w-14 shrink-0 cursor-pointer rounded-xl border border-linea bg-white p-1" value={color.hex} onChange={(e) => setColor({ ...color, hex: e.target.value })} />
            <input className="campo" placeholder="Nuevo color" value={color.nombre} onChange={(e) => setColor({ ...color, nombre: e.target.value })} />
            <button className="btn-secundario" onClick={() => run(() => guardarColor(usuario.id, color.nombre, color.hex), "Color agregado.") && setColor({ nombre: "", hex: color.hex })}>
              <Plus className="size-5" />
            </button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta/50">Tallas</h2>
        <div className="tarjeta space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {[...db.tallas]
              .sort((a, b) => a.orden - b.orden)
              .map((t) => (
                <span key={t.id} className="grid min-w-11 place-items-center rounded-lg bg-papel px-2.5 py-1.5 text-sm font-bold">
                  {t.nombre}
                </span>
              ))}
          </div>
          <div className="flex gap-2">
            <input className="campo uppercase" placeholder="Nueva talla (ej. XXL, 32)" value={talla} onChange={(e) => setTalla(e.target.value)} />
            <button className="btn-secundario" onClick={() => run(() => guardarTalla(usuario.id, talla), "Talla agregada.") && setTalla("")}>
              <Plus className="size-5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell soloAdmin>
      <Catalogo />
    </AppShell>
  );
}
