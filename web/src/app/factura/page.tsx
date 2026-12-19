"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Ban, CheckCircle2, MessageCircle, Printer, Share2 } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado, Vacio } from "@/components/ui";
import { DocumentoFactura, urlVerificacion } from "@/components/factura-documento";
import { anularFactura } from "@/lib/db";
import { dinero } from "@/lib/format";

function VerFactura() {
  const { db, usuario, esAdmin } = useApp();
  const p = useSearchParams();
  const f = db.facturas.find((x) => x.id === p.get("id"));
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  if (!f) return <Vacio>La factura no existe.</Vacio>;
  if (!esAdmin && f.usuarioId !== usuario.id) return <Vacio>Solo puedes ver tus propias facturas.</Vacio>;

  const texto = `${db.config.empresa}\nFactura ${f.numero} · ${f.cliente.nombre}\nTotal: ${dinero(f.total)}\nVerificar: ${urlVerificacion(f)}`;
  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Factura ${f.numero}`, text: texto });
      } catch {
        /* cancelado */
      }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    }
  };

  const anular = () => {
    try {
      if (!motivo.trim()) throw new Error("Escribe el motivo de la anulación.");
      anularFactura(usuario.id, f.id, motivo.trim());
      setAnulando(false);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print space-y-3">
        <Encabezado titulo={`Factura ${f.numero}`} volver="/ventas/" />
        {p.get("nueva") && (
          <Aviso tipo="ok">
            <span className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-5" /> Factura emitida. Las cajas quedaron como vendidas.
            </span>
          </Aviso>
        )}
        <div className="grid grid-cols-3 gap-2">
          <button className="btn-primario px-2" onClick={() => window.print()}>
            <Printer className="size-5" /> Imprimir
          </button>
          <button className="btn-secundario px-2" onClick={compartir}>
            <Share2 className="size-5" /> Compartir
          </button>
          <a className="btn-secundario px-2" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-5" /> WhatsApp
          </a>
        </div>
        <p className="text-center text-xs text-tinta/50">En “Imprimir” puedes elegir “Guardar como PDF”.</p>
      </div>

      <DocumentoFactura db={db} factura={f} />

      {esAdmin && f.estado === "emitida" && (
        <div className="no-print">
          {anulando ? (
            <div className="tarjeta space-y-3 p-4">
              <p className="text-sm">Al anular, las cajas de esta factura vuelven a bodega y se registra quién lo hizo.</p>
              <input className="campo" placeholder="Motivo de la anulación" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              {error && <Aviso tipo="error">{error}</Aviso>}
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-secundario" onClick={() => setAnulando(false)}>
                  Cancelar
                </button>
                <button className="btn-peligro" onClick={anular}>
                  Anular factura
                </button>
              </div>
            </div>
          ) : (
            <button className="btn w-full text-red-700" onClick={() => setAnulando(true)}>
              <Ban className="size-5" /> Anular factura
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <VerFactura />
    </AppShell>
  );
}
