"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BaseDatos, Factura } from "@/lib/types";
import { dinero, enLetras, fecha, numero } from "@/lib/format";
import { QR } from "./qr";

/** URL que va dentro del QR de la factura. */
export function urlVerificacion(f: Factura) {
  const origen = typeof window !== "undefined" ? window.location.origin : "";
  return `${origen}/verificar/?f=${encodeURIComponent(f.numero)}&v=${f.codigoVerificacion}`;
}

const ANCHO = 816; // 8,5 in a 96 dpi = tamaño carta

/**
 * Documento de la factura en tamaño carta. En pantalla se escala para caber
 * en el ancho del celular; al imprimir sale a tamaño real.
 */
export function DocumentoFactura({ db, factura }: { db: BaseDatos; factura: Factura }) {
  const caja = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [alto, setAlto] = useState<number | undefined>();
  const [url, setUrl] = useState("");

  useEffect(() => setUrl(urlVerificacion(factura)), [factura]);

  useLayoutEffect(() => {
    const medir = () => {
      if (!caja.current || !hoja.current) return;
      const e = Math.min(1, caja.current.clientWidth / ANCHO);
      setEscala(e);
      setAlto(hoja.current.offsetHeight * e);
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (caja.current) ro.observe(caja.current);
    if (hoja.current) ro.observe(hoja.current);
    return () => ro.disconnect();
  }, []);

  const c = db.config;
  const vendedor = db.usuarios.find((u) => u.id === factura.usuarioId);
  const unidades = factura.lineas.reduce((s, l) => s + l.cantidad, 0);
  const anulada = factura.estado === "anulada";
  const lineas = [...factura.lineas].sort(
    (a, b) => a.referenciaCodigo.localeCompare(b.referenciaCodigo) || a.color.localeCompare(b.color),
  );

  return (
    <div ref={caja} className="factura-marco w-full" style={{ height: alto }}>
      <div
        ref={hoja}
        className="factura-hoja relative origin-top-left overflow-hidden bg-white text-[13px] leading-snug text-[#1b2622] shadow-[0_1px_3px_rgba(0,0,0,.08),0_12px_40px_-12px_rgba(0,0,0,.18)]"
        style={{ width: ANCHO, minHeight: 1056, transform: `scale(${escala})` }}
      >
        {/* Franja lateral de marca */}
        <div className="absolute inset-y-0 left-0 w-[10px] bg-[#0f5c4d]" />
        <div className="absolute left-[10px] top-0 h-[150px] w-[4px] bg-[#e8a33d]" />

        {anulada && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <span className="-rotate-[28deg] rounded-xl border-[6px] border-red-600/50 px-10 py-2 text-[110px] font-black tracking-widest text-red-600/30">
              ANULADA
            </span>
          </div>
        )}

        <div className="flex min-h-[1056px] flex-col px-[56px] pb-[40px] pt-[48px]">
          {/* Encabezado */}
          <header className="flex items-start justify-between gap-8">
            <div className="flex gap-4">
              <div className="grid size-[64px] shrink-0 place-items-center rounded-2xl bg-[#0f5c4d]">
                <svg viewBox="0 0 512 512" className="size-[44px]" aria-hidden>
                  <path d="M256 104 400 178v156L256 408 112 334V178z" fill="none" stroke="#f6f4ef" strokeWidth="30" strokeLinejoin="round" />
                  <path d="M112 178l144 74 144-74M256 252v156" fill="none" stroke="#e8a33d" strokeWidth="30" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">{c.empresa}</h1>
                <p className="mt-0.5 font-semibold text-[#0f5c4d]">NIT {c.nit}</p>
                <p className="mt-1.5 text-[12px] text-[#56635e]">
                  {c.direccion} · {c.ciudad}
                  <br />
                  Tel. {c.telefono} · {c.email}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#56635e]">Factura de venta</p>
              <p className="mt-1 font-mono text-[34px] font-black leading-none tracking-tight">{factura.numero}</p>
              <div className="mt-3 inline-grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-left text-[12px]">
                <span className="text-[#56635e]">Fecha de emisión</span>
                <span className="font-semibold">{fecha(factura.fecha)}</span>
                <span className="text-[#56635e]">Hora</span>
                <span className="font-semibold">
                  {new Date(factura.fecha).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="text-[#56635e]">Forma de pago</span>
                <span className="font-semibold">{factura.formaPago}</span>
              </div>
            </div>
          </header>

          {/* Cliente + QR */}
          <section className="mt-8 grid grid-cols-[1fr_auto] overflow-hidden rounded-2xl border border-[#e4e0d6]">
            <div className="bg-[#f6f4ef] px-6 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0f5c4d]">Facturar a</p>
              <p className="mt-1 text-[18px] font-bold">{factura.cliente.nombre}</p>
              <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[12px]">
                <Dato k="CC / NIT" v={factura.cliente.documento} />
                <Dato k="Teléfono" v={factura.cliente.telefono} />
                <Dato k="Dirección" v={factura.cliente.direccion} />
                <Dato k="Ciudad" v={factura.cliente.ciudad} />
                <Dato k="Correo" v={factura.cliente.email} />
                <Dato k="Atendido por" v={vendedor?.nombre} />
              </div>
            </div>
            <div className="flex w-[176px] flex-col items-center justify-center gap-1.5 border-l border-[#e4e0d6] bg-white px-4 py-4">
              {url && <QR valor={url} tam={112} />}
              <p className="text-center text-[9.5px] font-medium leading-tight text-[#56635e]">Escanee para verificar</p>
              <p className="font-mono text-[10px] font-bold tracking-wider">{factura.codigoVerificacion}</p>
            </div>
          </section>

          {/* Detalle */}
          <table className="mt-7 w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#14201d] text-left text-[10.5px] uppercase tracking-[0.12em] text-white">
                <th className="rounded-l-lg bg-[#14201d] py-2.5 pl-4 font-semibold">Ref.</th>
                <th className="bg-[#14201d] py-2.5 font-semibold">Descripción</th>
                <th className="bg-[#14201d] py-2.5 font-semibold">Color</th>
                <th className="bg-[#14201d] py-2.5 text-center font-semibold">Talla</th>
                <th className="bg-[#14201d] py-2.5 text-right font-semibold">Cant.</th>
                <th className="bg-[#14201d] py-2.5 text-right font-semibold">Vr. unit.</th>
                <th className="rounded-r-lg bg-[#14201d] py-2.5 pr-4 text-right font-semibold">Vr. total</th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((l, i) => (
                <tr key={i} className="border-b border-[#ece9e1] even:bg-[#faf9f6]">
                  <td className="py-2 pl-4 font-mono text-[11.5px] font-semibold">{l.referenciaCodigo}</td>
                  <td className="py-2">{l.referenciaNombre}</td>
                  <td className="py-2">{l.color}</td>
                  <td className="py-2 text-center font-semibold">{l.talla}</td>
                  <td className="py-2 text-right tabular-nums">{numero(l.cantidad)}</td>
                  <td className="py-2 text-right tabular-nums">{dinero(l.precioUnitario)}</td>
                  <td className="py-2 pr-4 text-right font-semibold tabular-nums">{dinero(l.cantidad * l.precioUnitario)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Resumen */}
          <section className="mt-6 grid grid-cols-[1fr_290px] gap-8">
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#56635e]">Valor en letras</p>
                <p className="mt-1 font-medium italic">{enLetras(factura.total)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#56635e]">
                  Cajas despachadas · {factura.cajaCodigos.length} cajas · {numero(unidades)} unidades
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {factura.cajaCodigos.map((cod) => (
                    <span key={cod} className="rounded-md border border-[#e4e0d6] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold">
                      {cod}
                    </span>
                  ))}
                </div>
              </div>
              {factura.observaciones && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#56635e]">Observaciones</p>
                  <p className="mt-1">{factura.observaciones}</p>
                </div>
              )}
            </div>
            <div className="self-start overflow-hidden rounded-2xl border border-[#e4e0d6]">
              <div className="space-y-1.5 px-5 py-4 text-[13px]">
                <Total k="Subtotal" v={dinero(factura.subtotal)} />
                {factura.descuento > 0 && <Total k="Descuento" v={`− ${dinero(factura.descuento)}`} />}
                <Total k="Base gravable" v={dinero(factura.subtotal - factura.descuento)} />
                <Total k={`IVA ${factura.ivaPorcentaje}%`} v={dinero(factura.iva)} />
              </div>
              <div className="flex items-baseline justify-between bg-[#0f5c4d] px-5 py-3.5 text-white">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Total a pagar</span>
                <span className="text-[22px] font-extrabold tabular-nums">{dinero(factura.total)}</span>
              </div>
            </div>
          </section>

          {/* Firmas */}
          <section className="mt-auto grid grid-cols-2 gap-16 pt-16">
            <Firma titulo="Elaborado por" nombre={vendedor?.nombre ?? ""} />
            <Firma titulo="Recibí conforme" nombre="Nombre, CC y fecha" />
          </section>

          <footer className="mt-8 border-t border-[#e4e0d6] pt-4 text-[10.5px] leading-relaxed text-[#56635e]">
            <p>{c.notaFactura}</p>
            <p className="mt-1.5 flex justify-between gap-4">
              <span>Documento interno generado por el sistema de inventario. No reemplaza la factura electrónica DIAN.</span>
              <span className="shrink-0 font-mono">{factura.numero} · Pág. 1/1</span>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

function Dato({ k, v }: { k: string; v?: string }) {
  return (
    <p className="truncate">
      <span className="text-[#56635e]">{k}: </span>
      <span className="font-medium">{v || "—"}</span>
    </p>
  );
}

function Total({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[#56635e]">{k}</span>
      <span className="font-semibold tabular-nums">{v}</span>
    </div>
  );
}

function Firma({ titulo, nombre }: { titulo: string; nombre: string }) {
  return (
    <div>
      <div className="h-10 border-b border-[#1b2622]" />
      <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.15em]">{titulo}</p>
      <p className="text-[11px] text-[#56635e]">{nombre}</p>
    </div>
  );
}
