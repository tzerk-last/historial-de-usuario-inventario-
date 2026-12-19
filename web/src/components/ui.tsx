"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { EstadoCaja, TipoMovimiento } from "@/lib/types";

export function Encabezado({ titulo, volver, accion }: { titulo: string; volver?: string; accion?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      {volver && (
        <Link href={volver} className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-black/5" aria-label="Volver">
          <ChevronLeft className="size-6" />
        </Link>
      )}
      <h1 className="flex-1 text-[22px] font-bold tracking-tight">{titulo}</h1>
      {accion}
    </div>
  );
}

const estilosEstado: Record<EstadoCaja, { txt: string; cls: string }> = {
  empacada: { txt: "Empacada", cls: "bg-amber-100 text-amber-900" },
  en_bodega: { txt: "En bodega", cls: "bg-emerald-100 text-emerald-900" },
  vendida: { txt: "Vendida", cls: "bg-sky-100 text-sky-900" },
  despachada: { txt: "Despachada", cls: "bg-stone-200 text-stone-800" },
};

export function EstadoCajaBadge({ estado }: { estado: EstadoCaja }) {
  const e = estilosEstado[estado];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.cls}`}>{e.txt}</span>;
}

export const estilosMovimiento: Record<TipoMovimiento, { txt: string; color: string }> = {
  produccion: { txt: "Producción", color: "bg-amber-500" },
  entrada: { txt: "Entrada", color: "bg-emerald-600" },
  salida: { txt: "Salida", color: "bg-stone-500" },
  venta: { txt: "Venta", color: "bg-sky-600" },
  anulacion: { txt: "Anulación", color: "bg-red-600" },
  usuario: { txt: "Usuarios", color: "bg-violet-500" },
  catalogo: { txt: "Catálogo", color: "bg-violet-400" },
};

export function Aviso({ tipo, children }: { tipo: "ok" | "error" | "info"; children: React.ReactNode }) {
  const cls =
    tipo === "ok"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : tipo === "error"
        ? "border-red-200 bg-red-50 text-red-900"
        : "border-sky-200 bg-sky-50 text-sky-900";
  return <div className={`rounded-xl border px-3.5 py-3 text-sm ${cls}`}>{children}</div>;
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-linea p-8 text-center text-sm text-tinta/60">{children}</div>;
}

export function Cargando() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="size-8 animate-spin rounded-full border-[3px] border-marca/20 border-t-marca" />
    </div>
  );
}

export function PuntoColor({ hex }: { hex: string }) {
  return <span className="inline-block size-3 shrink-0 rounded-full ring-1 ring-black/15" style={{ background: hex }} />;
}
