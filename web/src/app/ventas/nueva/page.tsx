"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PackagePlus, QrCode, ReceiptText, Trash2, X } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado, PuntoColor } from "@/components/ui";
import { Escaner } from "@/components/escaner";
import { calcularTotales, crearFactura, lineasDeCajas, normalizarCodigo, unidadesCaja } from "@/lib/db";
import { dinero } from "@/lib/format";
import type { Cliente } from "@/lib/types";

const formasPago = ["Efectivo", "Transferencia", "Nequi / Daviplata", "Tarjeta", "Crédito 30 días"];

function NuevaVenta() {
  const { db, usuario } = useApp();
  const router = useRouter();
  const inicial = useSearchParams().get("c");
  const [ids, setIds] = useState<string[]>([]);
  const [escaneando, setEscaneando] = useState(false);
  const [elegir, setElegir] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; txt: string } | null>(null);
  const [cliente, setCliente] = useState<Cliente>({ nombre: "", documento: "", telefono: "", direccion: "", ciudad: "", email: "" });
  const [descuento, setDescuento] = useState(0);
  const [formaPago, setFormaPago] = useState(formasPago[0]);
  const [obs, setObs] = useState("");
  const [error, setError] = useState("");
  const enviando = useRef(false);

  const agregar = (texto: string) => {
    const cod = normalizarCodigo(texto);
    const caja = db.cajas.find((c) => c.codigo === cod);
    if (!caja) return setAviso({ ok: false, txt: `No existe la caja ${cod}.` });
    if (caja.estado !== "en_bodega") return setAviso({ ok: false, txt: `La caja ${cod} no está disponible (${caja.estado.replace("_", " ")}).` });
    if (ids.includes(caja.id)) return setAviso({ ok: false, txt: `La caja ${cod} ya está en esta venta.` });
    setIds((x) => (x.includes(caja.id) ? x : [...x, caja.id]));
    setAviso({ ok: true, txt: `Caja ${cod} agregada (${unidadesCaja(caja)} u.).` });
  };

  useEffect(() => {
    if (inicial) agregar(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicial]);

  const cajas = ids.map((id) => db.cajas.find((c) => c.id === id)!).filter(Boolean);
  const lineas = lineasDeCajas(db, cajas);
  const t = calcularTotales(lineas, descuento, db.config.ivaPorcentaje);
  const disponibles = db.cajas.filter((c) => c.estado === "en_bodega" && !ids.includes(c.id));

  const emitir = () => {
    if (enviando.current) return; // evita doble toque = venta duplicada
    enviando.current = true;
    try {
      const f = crearFactura(usuario.id, { cliente, cajaIds: ids, descuento, formaPago, observaciones: obs });
      router.replace(`/factura/?id=${f.id}&nueva=1`);
    } catch (e) {
      setError((e as Error).message);
      enviando.current = false;
    }
  };

  const campo = (k: keyof Cliente, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="etiqueta">{label}</label>
      <input className="campo" value={cliente[k] ?? ""} onChange={(e) => setCliente((c) => ({ ...c, [k]: e.target.value }))} {...extra} />
    </div>
  );

  return (
    <div className="space-y-5">
      <Encabezado titulo="Nueva venta" volver="/ventas/" />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tinta/50">1 · Cajas</h2>
        {escaneando ? (
          <div className="space-y-2">
            <Escaner onCodigo={agregar} />
            <button className="btn-secundario w-full" onClick={() => setEscaneando(false)}>
              <X className="size-5" /> Terminar de escanear
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-primario" onClick={() => setEscaneando(true)}>
              <QrCode className="size-5" /> Escanear cajas
            </button>
            <button className="btn-secundario" onClick={() => setElegir((v) => !v)}>
              <PackagePlus className="size-5" /> Elegir de lista
            </button>
          </div>
        )}
        {aviso && <Aviso tipo={aviso.ok ? "ok" : "error"}>{aviso.txt}</Aviso>}

        {elegir && !escaneando && (
          <ul className="tarjeta max-h-72 divide-y divide-linea overflow-y-auto">
            {disponibles.map((c) => {
              const ref = db.referencias.find((r) => r.id === c.referenciaId);
              return (
                <li key={c.id}>
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-papel" onClick={() => agregar(c.codigo)}>
                    <span className="font-mono font-bold">{c.codigo}</span>
                    <span className="flex-1 truncate text-sm text-tinta/70">{ref?.codigo} · {unidadesCaja(c)} u.</span>
                    <PackagePlus className="size-5 text-marca" />
                  </button>
                </li>
              );
            })}
            {!disponibles.length && <li className="px-4 py-3 text-sm text-tinta/60">No hay más cajas en bodega.</li>}
          </ul>
        )}

        {cajas.length > 0 && (
          <ul className="tarjeta divide-y divide-linea">
            {cajas.map((c) => {
              const ref = db.referencias.find((r) => r.id === c.referenciaId)!;
              const colores = [...new Set(c.items.map((i) => i.colorId))].map((id) => db.colores.find((x) => x.id === id)!);
              return (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono font-bold">{c.codigo}</p>
                    <p className="flex items-center gap-1.5 truncate text-sm text-tinta/70">
                      {colores.map((x) => <PuntoColor key={x.id} hex={x.hex} />)} {ref.codigo} · {unidadesCaja(c)} u.
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{dinero(unidadesCaja(c) * ref.precio)}</span>
                  <button className="grid size-10 place-items-center rounded-full text-red-700 hover:bg-red-50" onClick={() => setIds((x) => x.filter((y) => y !== c.id))} aria-label="Quitar">
                    <Trash2 className="size-5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tinta/50">2 · Cliente</h2>
        <div className="tarjeta grid gap-3 p-4 sm:grid-cols-2">
          {campo("nombre", "Nombre o razón social *")}
          {campo("documento", "Cédula / NIT *", { inputMode: "numeric" })}
          {campo("telefono", "Teléfono", { inputMode: "tel" })}
          {campo("ciudad", "Ciudad")}
          {campo("direccion", "Dirección")}
          {campo("email", "Correo", { type: "email", inputMode: "email" })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tinta/50">3 · Pago</h2>
        <div className="tarjeta grid gap-3 p-4 sm:grid-cols-2">
          <div>
            <label className="etiqueta">Forma de pago</label>
            <select className="campo" value={formaPago} onChange={(e) => setFormaPago(e.target.value)}>
              {formasPago.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="etiqueta">Descuento ($)</label>
            <input className="campo" type="number" inputMode="numeric" min={0} value={descuento || ""} placeholder="0" onChange={(e) => setDescuento(Math.max(0, parseInt(e.target.value) || 0))} />
          </div>
          <div className="sm:col-span-2">
            <label className="etiqueta">Observaciones</label>
            <input className="campo" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Opcional" />
          </div>
        </div>
      </section>

      <section className="tarjeta space-y-1.5 p-4 text-[15px]">
        <Fila k={`Subtotal (${lineas.reduce((s, l) => s + l.cantidad, 0)} u.)`} v={dinero(t.subtotal)} />
        {t.descuento > 0 && <Fila k="Descuento" v={`− ${dinero(t.descuento)}`} />}
        <Fila k={`IVA ${db.config.ivaPorcentaje}%`} v={dinero(t.iva)} />
        <div className="flex items-baseline justify-between border-t border-linea pt-2">
          <span className="font-semibold">Total</span>
          <span className="text-2xl font-bold tabular-nums">{dinero(t.total)}</span>
        </div>
      </section>

      {error && <Aviso tipo="error">{error}</Aviso>}
      <button className="btn-primario w-full text-base" onClick={emitir} disabled={!cajas.length}>
        <ReceiptText className="size-5" /> Emitir factura
      </button>
    </div>
  );
}

function Fila({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-tinta/80">
      <span>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <NuevaVenta />
    </AppShell>
  );
}
