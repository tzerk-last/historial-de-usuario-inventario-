"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, ShieldAlert, ShieldX } from "lucide-react";
import { useDB } from "@/lib/hooks";
import { dinero, fecha } from "@/lib/format";
import { Cargando } from "@/components/ui";

/** Página que abre el QR de la factura. No requiere iniciar sesión. */
function Verificar() {
  const db = useDB();
  const p = useSearchParams();
  if (!db) return <Cargando />;
  const numero = p.get("f") ?? "";
  const codigo = p.get("v") ?? "";
  const f = db.facturas.find((x) => x.numero === numero);
  const valida = f && f.codigoVerificacion === codigo;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <p className="text-center text-sm font-semibold text-tinta/60">{db.config.empresa} · Verificación de factura</p>
      {valida && f ? (
        <div className={`tarjeta overflow-hidden ${f.estado === "anulada" ? "border-red-300" : "border-emerald-300"}`}>
          <div className={`flex items-center gap-3 px-5 py-4 text-white ${f.estado === "anulada" ? "bg-red-700" : "bg-emerald-700"}`}>
            {f.estado === "anulada" ? <ShieldAlert className="size-8" /> : <BadgeCheck className="size-8" />}
            <div>
              <p className="text-lg font-bold">{f.estado === "anulada" ? "Factura anulada" : "Factura auténtica"}</p>
              <p className="text-sm opacity-80">Emitida por {db.config.empresa}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 p-5 text-sm">
            <div><dt className="text-tinta/50">Número</dt><dd className="font-mono font-bold">{f.numero}</dd></div>
            <div><dt className="text-tinta/50">Fecha</dt><dd className="font-semibold">{fecha(f.fecha)}</dd></div>
            <div className="col-span-2"><dt className="text-tinta/50">Cliente</dt><dd className="font-semibold">{f.cliente.nombre}</dd></div>
            <div><dt className="text-tinta/50">Cajas</dt><dd className="font-semibold">{f.cajaCodigos.length}</dd></div>
            <div><dt className="text-tinta/50">Total</dt><dd className="font-bold">{dinero(f.total)}</dd></div>
          </dl>
        </div>
      ) : (
        <div className="tarjeta flex items-center gap-3 border-red-300 p-5">
          <ShieldX className="size-8 text-red-700" />
          <div>
            <p className="font-bold">No se pudo verificar</p>
            <p className="text-sm text-tinta/60">El código no corresponde a ninguna factura registrada.</p>
          </div>
        </div>
      )}
      <p className="text-center text-xs text-tinta/50">
        Versión de demostración: los datos viven en este navegador, así que la verificación solo funciona en el equipo donde se emitió la factura.
      </p>
    </div>
  );
}

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <Verificar />
    </Suspense>
  );
}
