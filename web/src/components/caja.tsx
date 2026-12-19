"use client";

import Link from "next/link";
import type { BaseDatos, Caja } from "@/lib/types";
import { unidadesCaja } from "@/lib/db";
import { dinero, fechaHora } from "@/lib/format";
import { EstadoCajaBadge, PuntoColor } from "./ui";
import { QR } from "./qr";

/** Tarjeta con todo lo que hay dentro de una caja y su trazabilidad. */
export function DetalleCaja({ db, caja, conHistorial = false }: { db: BaseDatos; caja: Caja; conHistorial?: boolean }) {
  const ref = db.referencias.find((r) => r.id === caja.referenciaId);
  const lote = db.lotes.find((l) => l.id === caja.loteId);
  const factura = caja.facturaId ? db.facturas.find((f) => f.id === caja.facturaId) : undefined;
  const total = unidadesCaja(caja);
  const historial = db.movimientos.filter((m) => m.cajaId === caja.id || (factura && m.facturaId === factura.id));

  return (
    <div className="tarjeta overflow-hidden">
      <div className="flex items-start gap-4 p-4">
        <QR valor={caja.codigo} tam={76} className="shrink-0 rounded-lg bg-white p-1 ring-1 ring-linea" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-lg font-bold tracking-wide">{caja.codigo}</p>
          <p className="truncate text-[15px] font-medium">
            {ref?.codigo} · {ref?.nombre}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <EstadoCajaBadge estado={caja.estado} />
            <span className="text-xs text-tinta/60">{total} unidades</span>
          </div>
        </div>
      </div>
      <table className="w-full border-t border-linea text-sm">
        <thead className="bg-papel/60 text-left text-xs text-tinta/60">
          <tr>
            <th className="px-4 py-2 font-medium">Color</th>
            <th className="px-2 py-2 font-medium">Talla</th>
            <th className="px-4 py-2 text-right font-medium">Cant.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {caja.items.map((it, i) => {
            const c = db.colores.find((x) => x.id === it.colorId);
            const t = db.tallas.find((x) => x.id === it.tallaId);
            return (
              <tr key={i}>
                <td className="px-4 py-2">
                  <span className="flex items-center gap-2">
                    <PuntoColor hex={c?.hex ?? "#ccc"} /> {c?.nombre}
                  </span>
                </td>
                <td className="px-2 py-2 font-semibold">{t?.nombre}</td>
                <td className="px-4 py-2 text-right tabular-nums">{it.cantidad}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-linea px-4 py-3 text-sm">
        <div>
          <dt className="text-xs text-tinta/50">Lote de producción</dt>
          <dd className="font-medium">{lote?.codigo ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-tinta/50">Valor</dt>
          <dd className="font-medium">{ref ? dinero(ref.precio * total) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-tinta/50">Empacada</dt>
          <dd className="font-medium">{fechaHora(caja.creadaEn)}</dd>
        </div>
        <div>
          <dt className="text-xs text-tinta/50">Factura</dt>
          <dd className="font-medium">
            {factura ? (
              <Link className="text-marca underline" href={`/factura/?id=${factura.id}`}>
                {factura.numero}
              </Link>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
      {conHistorial && historial.length > 0 && (
        <div className="border-t border-linea px-4 py-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tinta/50">Trazabilidad</p>
          <ol className="space-y-2 border-l-2 border-linea pl-3 text-sm">
            {historial
              .slice()
              .reverse()
              .map((m) => (
                <li key={m.id}>
                  <p>{m.descripcion}</p>
                  <p className="text-xs text-tinta/50">
                    {db.usuarios.find((u) => u.id === m.usuarioId)?.nombre} · {fechaHora(m.fecha)}
                  </p>
                </li>
              ))}
          </ol>
        </div>
      )}
    </div>
  );
}
