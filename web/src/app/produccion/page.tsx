"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Factory, Minus, Plus, Printer } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado, PuntoColor } from "@/components/ui";
import { crearLote } from "@/lib/db";
import { fechaHora, numero } from "@/lib/format";

function Produccion() {
  const { db, usuario } = useApp();
  const refs = db.referencias.filter((r) => r.activo);
  const tallas = [...db.tallas].sort((a, b) => a.orden - b.orden);
  const [refId, setRefId] = useState(refs[0]?.id ?? "");
  const [colores, setColores] = useState<string[]>([db.colores[0]?.id].filter(Boolean));
  const [cant, setCant] = useState<Record<string, number>>({});
  const [numCajas, setNumCajas] = useState(1);
  const [nota, setNota] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; txt: string; loteId?: string } | null>(null);

  const k = (c: string, t: string) => `${c}|${t}`;
  const porCaja = useMemo(() => colores.reduce((s, c) => s + tallas.reduce((s2, t) => s2 + (cant[k(c, t.id)] || 0), 0), 0), [colores, tallas, cant]);

  const toggleColor = (id: string) => setColores((cs) => (cs.includes(id) ? cs.filter((x) => x !== id) : [...cs, id]));

  const guardar = () => {
    try {
      const items = colores.flatMap((c) => tallas.map((t) => ({ colorId: c, tallaId: t.id, cantidad: cant[k(c, t.id)] || 0 })));
      const cajas = crearLote(usuario.id, refId, items, numCajas, nota.trim() || undefined);
      setMsg({ ok: true, txt: `Se empacaron ${cajas.length} cajas (${cajas[0].codigo} a ${cajas[cajas.length - 1].codigo}). Imprime las etiquetas y pégalas en cada caja.`, loteId: cajas[0].loteId });
      setCant({});
      setNota("");
      setNumCajas(1);
    } catch (e) {
      setMsg({ ok: false, txt: (e as Error).message });
    }
  };

  return (
    <div className="space-y-5">
      <Encabezado titulo="Producción y empaquetado" volver="/mas/" />

      <section className="tarjeta space-y-4 p-4">
        <div>
          <label className="etiqueta">Referencia</label>
          <select className="campo" value={refId} onChange={(e) => setRefId(e.target.value)}>
            {refs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.codigo} · {r.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="etiqueta">Colores en la caja</label>
          <div className="flex flex-wrap gap-2">
            {db.colores.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleColor(c.id)}
                className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium ring-1 ${colores.includes(c.id) ? "bg-tinta text-white ring-tinta" : "bg-white ring-linea"}`}
              >
                <PuntoColor hex={c.hex} /> {c.nombre}
              </button>
            ))}
          </div>
        </div>

        {colores.length > 0 && (
          <div>
            <label className="etiqueta">Unidades por caja (color × talla)</label>
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="text-sm">
                <thead>
                  <tr>
                    <th />
                    {tallas.map((t) => (
                      <th key={t.id} className="px-1 pb-1 text-center text-xs font-semibold text-tinta/60">{t.nombre}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {colores.map((cid) => {
                    const c = db.colores.find((x) => x.id === cid)!;
                    return (
                      <tr key={cid}>
                        <td className="whitespace-nowrap pr-2 text-sm">
                          <span className="flex items-center gap-1.5"><PuntoColor hex={c.hex} />{c.nombre}</span>
                        </td>
                        {tallas.map((t) => (
                          <td key={t.id} className="p-1">
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              className="w-14 rounded-lg border border-linea bg-white px-1 py-2 text-center tabular-nums outline-none focus:border-marca"
                              value={cant[k(cid, t.id)] || ""}
                              placeholder="0"
                              onChange={(e) => setCant((x) => ({ ...x, [k(cid, t.id)]: Math.max(0, parseInt(e.target.value) || 0) }))}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="etiqueta">Número de cajas iguales</label>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secundario w-12 px-0" onClick={() => setNumCajas((n) => Math.max(1, n - 1))} aria-label="Menos">
                <Minus className="size-5" />
              </button>
              <input
                type="number"
                inputMode="numeric"
                className="campo w-20 text-center text-lg font-bold"
                value={numCajas}
                onChange={(e) => setNumCajas(Math.min(200, Math.max(1, parseInt(e.target.value) || 1)))}
              />
              <button type="button" className="btn-secundario w-12 px-0" onClick={() => setNumCajas((n) => Math.min(200, n + 1))} aria-label="Más">
                <Plus className="size-5" />
              </button>
            </div>
          </div>
          <div className="pb-1 text-right">
            <p className="text-xs text-tinta/50">Total</p>
            <p className="text-lg font-bold tabular-nums">{numero(porCaja * numCajas)} u.</p>
          </div>
        </div>

        <div>
          <label className="etiqueta">Nota (opcional)</label>
          <input className="campo" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: pedido Almacenes El Trébol" />
        </div>

        {msg && (
          <Aviso tipo={msg.ok ? "ok" : "error"}>
            {msg.txt}
            {msg.loteId && (
              <Link href={`/etiquetas/?lote=${msg.loteId}`} className="mt-2 flex items-center gap-1 font-semibold underline">
                <Printer className="size-4" /> Imprimir etiquetas QR
              </Link>
            )}
          </Aviso>
        )}

        <button className="btn-primario w-full" onClick={guardar} disabled={!porCaja}>
          <Factory className="size-5" /> Empacar {numCajas} {numCajas === 1 ? "caja" : "cajas"}
        </button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta/50">Lotes recientes</h2>
        <ul className="tarjeta divide-y divide-linea">
          {db.lotes.slice(0, 15).map((l) => {
            const ref = db.referencias.find((r) => r.id === l.referenciaId);
            const cajas = db.cajas.filter((c) => c.loteId === l.id);
            const pendientes = cajas.filter((c) => c.estado === "empacada").length;
            return (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {l.codigo} <span className="font-normal text-tinta/60">· {ref?.codigo}</span>
                  </p>
                  <p className="text-xs text-tinta/55">
                    {l.cajas} cajas · {fechaHora(l.creadoEn)}
                    {pendientes > 0 && <span className="font-semibold text-amber-700"> · {pendientes} sin entrar</span>}
                  </p>
                </div>
                <Link href={`/etiquetas/?lote=${l.id}`} className="grid size-10 place-items-center rounded-full ring-1 ring-linea" aria-label="Imprimir etiquetas">
                  <Printer className="size-5" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell soloAdmin>
      <Produccion />
    </AppShell>
  );
}
