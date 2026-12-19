"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { EstadoCajaBadge, PuntoColor, Vacio } from "@/components/ui";
import { calcularStock, unidadesCaja } from "@/lib/db";
import { dinero, numero } from "@/lib/format";
import type { EstadoCaja } from "@/lib/types";

function Inventario() {
  const { db } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const vista = params.get("vista") === "cajas" ? "cajas" : "stock";
  const [estado, setEstado] = useState<EstadoCaja | "todas">((params.get("estado") as EstadoCaja) || "en_bodega");
  const [q, setQ] = useState("");

  const stock = calcularStock(db);
  const tallas = [...db.tallas].sort((a, b) => a.orden - b.orden);
  const filtro = q.trim().toLowerCase();

  const porRef = db.referencias
    .map((ref) => {
      const filas = stock.filter((f) => f.referencia.id === ref.id);
      return { ref, filas, unidades: filas.reduce((s, f) => s + f.unidades, 0) };
    })
    .filter((g) => !filtro || g.ref.codigo.toLowerCase().includes(filtro) || g.ref.nombre.toLowerCase().includes(filtro));

  const cajas = db.cajas.filter((c) => {
    if (estado !== "todas" && c.estado !== estado) return false;
    if (!filtro) return true;
    const ref = db.referencias.find((r) => r.id === c.referenciaId);
    return c.codigo.toLowerCase().includes(filtro) || ref?.codigo.toLowerCase().includes(filtro) || ref?.nombre.toLowerCase().includes(filtro);
  });

  const totalU = stock.reduce((s, f) => s + f.unidades, 0);
  const valor = stock.reduce((s, f) => s + f.unidades * f.referencia.precio, 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight">Inventario</h1>
        <p className="text-sm text-tinta/60">
          {numero(totalU)} unidades disponibles · {dinero(valor)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 ring-1 ring-linea">
        {(["stock", "cajas"] as const).map((v) => (
          <button
            key={v}
            onClick={() => router.replace(v === "stock" ? "/inventario/" : "/inventario/?vista=cajas")}
            className={`min-h-11 rounded-xl text-sm font-semibold ${vista === v ? "bg-marca text-white" : "text-tinta/60"}`}
          >
            {v === "stock" ? "Por referencia" : "Por caja"}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-tinta/40" />
        <input className="campo pl-10" placeholder={vista === "stock" ? "Buscar referencia…" : "Buscar caja o referencia…"} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {vista === "stock" ? (
        <div className="space-y-3">
          {porRef.map(({ ref, filas, unidades }) => {
            const colores = db.colores.filter((c) => filas.some((f) => f.color.id === c.id));
            const tallasRef = tallas.filter((t) => filas.some((f) => f.talla.id === t.id));
            return (
              <div key={ref.id} className="tarjeta overflow-hidden">
                <div className="flex items-baseline justify-between gap-2 px-4 pb-2 pt-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-tinta/50">{ref.codigo}</p>
                    <p className="truncate font-semibold">{ref.nombre}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold tabular-nums">{numero(unidades)}</p>
                    <p className="text-[11px] text-tinta/50">unidades</p>
                  </div>
                </div>
                {filas.length ? (
                  <div className="overflow-x-auto border-t border-linea">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-papel/60 text-xs text-tinta/60">
                          <th className="sticky left-0 bg-papel px-4 py-2 text-left font-medium">Color</th>
                          {tallasRef.map((t) => (
                            <th key={t.id} className="px-3 py-2 text-center font-semibold">{t.nombre}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-linea">
                        {colores.map((c) => (
                          <tr key={c.id}>
                            <td className="sticky left-0 bg-white px-4 py-2">
                              <span className="flex items-center gap-2 whitespace-nowrap">
                                <PuntoColor hex={c.hex} /> {c.nombre}
                              </span>
                            </td>
                            {tallasRef.map((t) => {
                              const f = filas.find((x) => x.color.id === c.id && x.talla.id === t.id);
                              return (
                                <td key={t.id} className={`px-3 py-2 text-center tabular-nums ${f ? "font-semibold" : "text-tinta/25"}`}>
                                  {f ? f.unidades : "·"}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t border-linea px-4 py-3 text-sm text-tinta/50">Sin unidades en bodega.</p>
                )}
              </div>
            );
          })}
          {!porRef.length && <Vacio>No hay referencias que coincidan.</Vacio>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {(
              [
                ["en_bodega", "En bodega"],
                ["empacada", "Empacadas"],
                ["vendida", "Vendidas"],
                ["despachada", "Despachadas"],
                ["todas", "Todas"],
              ] as const
            ).map(([e, txt]) => (
              <button
                key={e}
                onClick={() => setEstado(e)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 ${estado === e ? "bg-tinta text-white ring-tinta" : "bg-white text-tinta/70 ring-linea"}`}
              >
                {txt} <span className="opacity-60">{e === "todas" ? db.cajas.length : db.cajas.filter((c) => c.estado === e).length}</span>
              </button>
            ))}
          </div>
          {cajas.length ? (
            <ul className="tarjeta divide-y divide-linea overflow-hidden">
              {cajas.map((c) => {
                const ref = db.referencias.find((r) => r.id === c.referenciaId);
                const colores = [...new Set(c.items.map((i) => i.colorId))].map((id) => db.colores.find((x) => x.id === id));
                return (
                  <li key={c.id}>
                    <Link href={`/cajas/ver/?c=${c.codigo}`} className="flex items-center gap-3 px-4 py-3 active:bg-papel">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold">{c.codigo}</span>
                          <EstadoCajaBadge estado={c.estado} />
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-tinta/70">
                          {colores.map((x) => x && <PuntoColor key={x.id} hex={x.hex} />)}
                          {ref?.codigo} · {unidadesCaja(c)} u.
                        </p>
                      </div>
                      <ChevronRight className="size-5 text-tinta/30" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Vacio>No hay cajas en este estado.</Vacio>
          )}
        </div>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Inventario />
    </AppShell>
  );
}
