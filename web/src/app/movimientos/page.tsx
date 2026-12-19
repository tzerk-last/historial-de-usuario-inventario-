"use client";

import { useState } from "react";
import { AppShell, useApp } from "@/components/shell";
import { EnVivo, ListaMovimientos } from "@/components/movimientos";
import { estilosMovimiento } from "@/components/ui";
import type { TipoMovimiento } from "@/lib/types";

function Movimientos() {
  const { db, usuario, esAdmin } = useApp();
  const [tipo, setTipo] = useState<TipoMovimiento | "todos">("todos");
  const [quien, setQuien] = useState<string>(esAdmin ? "todos" : usuario.id);
  const [limite, setLimite] = useState(50);

  const lista = db.movimientos.filter(
    (m) => (tipo === "todos" || m.tipo === tipo) && (esAdmin ? quien === "todos" || m.usuarioId === quien : m.usuarioId === usuario.id),
  );
  const tipos = (Object.keys(estilosMovimiento) as TipoMovimiento[]).filter((t) => esAdmin || !["usuario", "catalogo"].includes(t));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-bold tracking-tight">{esAdmin ? "Movimientos" : "Mis operaciones"}</h1>
        <EnVivo />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimiento | "todos")}>
          <option value="todos">Todos los tipos</option>
          {tipos.map((t) => (
            <option key={t} value={t}>
              {estilosMovimiento[t].txt}
            </option>
          ))}
        </select>
        {esAdmin ? (
          <select className="campo" value={quien} onChange={(e) => setQuien(e.target.value)}>
            <option value="todos">Todos los usuarios</option>
            {db.usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </select>
        ) : (
          <div className="campo text-tinta/60">{usuario.nombre}</div>
        )}
      </div>
      <p className="text-sm text-tinta/60">{lista.length} registros</p>
      <ListaMovimientos db={db} movimientos={lista.slice(0, limite)} />
      {lista.length > limite && (
        <button className="btn-secundario w-full" onClick={() => setLimite((l) => l + 50)}>
          Ver más
        </button>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Movimientos />
    </AppShell>
  );
}
