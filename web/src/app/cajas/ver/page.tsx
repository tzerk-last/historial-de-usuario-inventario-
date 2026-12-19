"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer, ShoppingCart } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { DetalleCaja } from "@/components/caja";
import { Encabezado, Vacio } from "@/components/ui";

function VerCaja() {
  const { db } = useApp();
  const codigo = useSearchParams().get("c") ?? "";
  const caja = db.cajas.find((c) => c.codigo === codigo);
  return (
    <div className="space-y-3">
      <Encabezado titulo="Caja" volver="/inventario/?vista=cajas" />
      {caja ? (
        <>
          <DetalleCaja db={db} caja={caja} conHistorial />
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/etiquetas/?c=${caja.codigo}`} className="btn-secundario">
              <Printer className="size-5" /> Etiqueta
            </Link>
            {caja.estado === "en_bodega" && (
              <Link href={`/ventas/nueva/?c=${caja.codigo}`} className="btn bg-sky-600 text-white">
                <ShoppingCart className="size-5" /> Vender
              </Link>
            )}
          </div>
        </>
      ) : (
        <Vacio>No existe la caja {codigo}.</Vacio>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <VerCaja />
    </AppShell>
  );
}
