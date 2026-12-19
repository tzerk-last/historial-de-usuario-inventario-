"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Plus, Search } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Vacio } from "@/components/ui";
import { dinero, fecha } from "@/lib/format";

function Ventas() {
  const { db, usuario, esAdmin } = useApp();
  const [q, setQ] = useState("");
  const f = q.trim().toLowerCase();
  // Los operadores ven solo sus propias ventas; el administrador ve todas.
  const facturas = db.facturas
    .filter((x) => esAdmin || x.usuarioId === usuario.id)
    .filter((x) => !f || x.numero.toLowerCase().includes(f) || x.cliente.nombre.toLowerCase().includes(f) || x.cliente.documento.includes(f));
  const total = facturas.filter((x) => x.estado === "emitida").reduce((s, x) => s + x.total, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="text-[22px] font-bold tracking-tight">{esAdmin ? "Ventas" : "Mis ventas"}</h1>
          <p className="text-sm text-tinta/60">
            {facturas.length} facturas · {dinero(total)}
          </p>
        </div>
        <Link href="/ventas/nueva/" className="btn-primario">
          <Plus className="size-5" /> Nueva
        </Link>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-tinta/40" />
        <input className="campo pl-10" placeholder="Buscar por número, cliente o NIT…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {facturas.length ? (
        <ul className="tarjeta divide-y divide-linea overflow-hidden">
          {facturas.map((x) => (
            <li key={x.id}>
              <Link href={`/factura/?id=${x.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-papel">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="font-mono font-bold">{x.numero}</span>
                    {x.estado === "anulada" && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Anulada</span>}
                  </p>
                  <p className="truncate text-sm text-tinta/70">{x.cliente.nombre}</p>
                  <p className="text-xs text-tinta/50">
                    {fecha(x.fecha)} · {x.cajaIds.length} cajas · {db.usuarios.find((u) => u.id === x.usuarioId)?.nombre}
                  </p>
                </div>
                <span className={`font-bold tabular-nums ${x.estado === "anulada" ? "text-tinta/40 line-through" : ""}`}>{dinero(x.total)}</span>
                <ChevronRight className="size-5 text-tinta/30" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vacio>Todavía no hay facturas.</Vacio>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Ventas />
    </AppShell>
  );
}
