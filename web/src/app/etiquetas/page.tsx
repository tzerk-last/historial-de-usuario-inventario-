"use client";

import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Encabezado, Vacio } from "@/components/ui";
import { QR } from "@/components/qr";
import { unidadesCaja } from "@/lib/db";
import { fecha } from "@/lib/format";

/** Etiquetas de 10 × 6,5 cm para pegar en las cajas (2 por fila en carta). */
function Etiquetas() {
  const { db } = useApp();
  const p = useSearchParams();
  const lote = p.get("lote");
  const codigo = p.get("c");
  const cajas = db.cajas
    .filter((c) => (lote ? c.loteId === lote : c.codigo === codigo))
    .sort((a, b) => a.codigo.localeCompare(b.codigo));

  return (
    <div>
      <div className="no-print">
        <Encabezado
          titulo="Etiquetas QR"
          volver={lote ? "/produccion/" : `/cajas/ver/?c=${codigo}`}
          accion={
            cajas.length > 0 && (
              <button className="btn-primario" onClick={() => window.print()}>
                <Printer className="size-5" /> Imprimir
              </button>
            )
          }
        />
        <p className="mb-4 text-sm text-tinta/60">{cajas.length} etiquetas. Pégalas en un lado visible de cada caja.</p>
      </div>
      {!cajas.length && <Vacio>No hay cajas para imprimir.</Vacio>}
      <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-[4mm] print:p-[10mm]">
        {cajas.map((c) => {
          const ref = db.referencias.find((r) => r.id === c.referenciaId);
          const l = db.lotes.find((x) => x.id === c.loteId);
          const colores = [...new Set(c.items.map((i) => db.colores.find((x) => x.id === i.colorId)?.nombre))].join(", ");
          const tallas = db.tallas
            .filter((t) => c.items.some((i) => i.tallaId === t.id))
            .sort((a, b) => a.orden - b.orden)
            .map((t) => `${t.nombre}×${c.items.filter((i) => i.tallaId === t.id).reduce((s, i) => s + i.cantidad, 0)}`)
            .join("  ");
          return (
            <div
              key={c.id}
              className="flex break-inside-avoid overflow-hidden rounded-xl border-2 border-tinta bg-white print:h-[65mm] print:rounded-md"
            >
              <div className="flex flex-col items-center justify-center gap-1 border-r-2 border-dashed border-tinta/30 p-3">
                <QR valor={c.codigo} tam={120} />
                <span className="font-mono text-sm font-bold tracking-wider">{c.codigo}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-tinta/50">{db.config.empresa}</p>
                <p className="mt-1 font-mono text-xl font-black leading-none">{ref?.codigo}</p>
                <p className="text-sm font-semibold leading-tight">{ref?.nombre}</p>
                <p className="mt-2 text-xs"><b>Color:</b> {colores}</p>
                <p className="text-xs"><b>Tallas:</b> {tallas}</p>
                <div className="mt-auto flex items-end justify-between pt-2">
                  <span className="text-[11px] text-tinta/60">
                    {l?.codigo} · {fecha(c.creadaEn)}
                  </span>
                  <span className="whitespace-nowrap rounded-md bg-tinta px-2 py-0.5 text-sm font-bold text-white">{unidadesCaja(c)} u.</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Etiquetas />
    </AppShell>
  );
}
