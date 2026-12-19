"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado } from "@/components/ui";
import { cambiarEstadoUsuario, guardarUsuario } from "@/lib/db";
import { fecha } from "@/lib/format";
import type { Rol } from "@/lib/types";

type Form = { id?: string; nombre: string; usuario: string; rol: Rol; password: string };

function Usuarios() {
  const { db, usuario } = useApp();
  const [form, setForm] = useState<Form | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);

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
        titulo="Usuarios"
        volver="/mas/"
        accion={
          <button className="btn-primario" onClick={() => setForm({ nombre: "", usuario: "", rol: "operador", password: "" })}>
            <Plus className="size-5" /> Nuevo
          </button>
        }
      />
      <p className="text-sm text-tinta/60">
        El administrador tiene acceso completo. Los operadores escanean, registran entradas, salidas y ventas, y ven solo sus propias operaciones.
      </p>
      {msg && <Aviso tipo={msg.ok ? "ok" : "error"}>{msg.txt}</Aviso>}

      {form && (
        <div className="tarjeta space-y-3 p-4">
          <p className="font-semibold">{form.id ? "Editar usuario" : "Nuevo usuario"}</p>
          <div>
            <label className="etiqueta">Nombre completo</label>
            <input className="campo" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="etiqueta">Usuario</label>
              <input className="campo lowercase" autoCapitalize="none" value={form.usuario} onChange={(e) => setForm({ ...form, usuario: e.target.value })} />
            </div>
            <div>
              <label className="etiqueta">Rol</label>
              <select className="campo" value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value as Rol })}>
                <option value="operador">Operador</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
          </div>
          <div>
            <label className="etiqueta">{form.id ? "Nueva contraseña (déjala vacía para no cambiarla)" : "Contraseña"}</label>
            <input className="campo" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secundario" onClick={() => setForm(null)}>
              Cancelar
            </button>
            <button className="btn-primario" onClick={() => run(() => guardarUsuario(usuario.id, form), "Usuario guardado.") && setForm(null)}>
              Guardar
            </button>
          </div>
        </div>
      )}

      <ul className="tarjeta divide-y divide-linea overflow-hidden">
        {db.usuarios.map((u) => (
          <li key={u.id} className={`flex items-center gap-3 px-4 py-3 ${u.activo ? "" : "opacity-55"}`}>
            <span className={`grid size-10 shrink-0 place-items-center rounded-full font-bold text-white ${u.rol === "admin" ? "bg-tinta" : "bg-marca"}`}>
              {u.nombre.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{u.nombre}</p>
              <p className="text-xs text-tinta/55">
                @{u.usuario} · {u.rol === "admin" ? "Administrador" : "Operador"} · desde {fecha(u.creadoEn)}
              </p>
            </div>
            <button className="grid size-10 place-items-center rounded-full hover:bg-papel" aria-label="Editar" onClick={() => setForm({ id: u.id, nombre: u.nombre, usuario: u.usuario, rol: u.rol, password: "" })}>
              <Pencil className="size-4" />
            </button>
            {u.id !== usuario.id && (
              <button
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${u.activo ? "text-red-700 ring-red-200" : "text-emerald-700 ring-emerald-200"}`}
                onClick={() => run(() => cambiarEstadoUsuario(usuario.id, u.id, !u.activo), u.activo ? "Usuario desactivado." : "Usuario activado.")}
              >
                {u.activo ? "Desactivar" : "Activar"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell soloAdmin>
      <Usuarios />
    </AppShell>
  );
}
