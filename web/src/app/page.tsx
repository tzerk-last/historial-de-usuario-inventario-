"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, Factory, PackageCheck, QrCode, ReceiptText } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { EnVivo, ListaMovimientos } from "@/components/movimientos";
import { calcularStock, unidadesCaja } from "@/lib/db";
import { dinero, numero } from "@/lib/format";

function Inicio() {
  const { db, usuario, esAdmin } = useApp();
  const stock = calcularStock(db);
  const unidades = stock.reduce((s, f) => s + f.unidades, 0);
  const enBodega = db.cajas.filter((c) => c.estado === "en_bodega").length;
  const pendientes = db.cajas.filter((c) => c.estado === "empacada");
  const hoy = new Date().toDateString();
  const ventasHoy = db.facturas.filter((f) => f.estado === "emitida" && new Date(f.fecha).toDateString() === hoy);
  const mes = new Date().getMonth();
  const ventasMes = db.facturas.filter((f) => f.estado === "emitida" && new Date(f.fecha).getMonth() === mes);
  const movs = esAdmin ? db.movimientos : db.movimientos.filter((m) => m.usuarioId === usuario.id);

  const acciones = [
    { href: "/escanear/?modo=entrada", txt: "Registrar entrada", icono: ArrowDownToLine, cls: "bg-emerald-600" },
    { href: "/ventas/nueva/", txt: "Nueva venta", icono: ReceiptText, cls: "bg-sky-600" },
    { href: "/escanear/?modo=salida", txt: "Registrar salida", icono: ArrowUpFromLine, cls: "bg-stone-600" },
    esAdmin
      ? { href: "/produccion/", txt: "Producción", icono: Factory, cls: "bg-amber-600" }
      : { href: "/escanear/", txt: "Consultar caja", icono: QrCode, cls: "bg-marca" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-tinta/60">Hola, {usuario.nombre.split(" ")[0]}</p>
        <h1 className="text-[26px] font-bold tracking-tight">¿Qué vamos a registrar?</h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {acciones.map((a) => (
          <Link key={a.href} href={a.href} className="tarjeta flex flex-col gap-3 p-4 active:scale-[0.98]">
            <span className={`grid size-11 place-items-center rounded-xl text-white ${a.cls}`}>
              <a.icono className="size-6" />
            </span>
            <span className="font-semibold leading-tight">{a.txt}</span>
          </Link>
        ))}
      </div>

      {esAdmin && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta/50">Resumen</h2>
          <div className="grid grid-cols-2 gap-3">
            <Kpi titulo="Unidades en bodega" valor={numero(unidades)} sub={`${enBodega} cajas`} href="/inventario/" />
            <Kpi titulo="Ventas de hoy" valor={dinero(ventasHoy.reduce((s, f) => s + f.total, 0))} sub={`${ventasHoy.length} facturas`} href="/ventas/" />
            <Kpi titulo="Ventas del mes" valor={dinero(ventasMes.reduce((s, f) => s + f.total, 0))} sub={`${ventasMes.length} facturas`} href="/ventas/" />
            <Kpi
              titulo="Pendientes de entrada"
              valor={numero(pendientes.length)}
              sub={`${numero(pendientes.reduce((s, c) => s + unidadesCaja(c), 0))} u. empacadas`}
              href="/inventario/?vista=cajas&estado=empacada"
              alerta={pendientes.length > 0}
            />
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-tinta/50">
            {esAdmin ? "Movimientos de la fábrica" : "Mis operaciones"}
          </h2>
          {esAdmin ? <EnVivo /> : null}
        </div>
        <ListaMovimientos db={db} movimientos={movs.slice(0, 8)} />
        <Link href="/movimientos/" className="mt-2 flex items-center justify-center gap-1 py-2 text-sm font-semibold text-marca">
          <PackageCheck className="size-4" /> Ver todo el historial
        </Link>
      </section>
    </div>
  );
}

function Kpi({ titulo, valor, sub, href, alerta }: { titulo: string; valor: string; sub: string; href: string; alerta?: boolean }) {
  return (
    <Link href={href} className={`tarjeta block p-4 ${alerta ? "border-amber-300 bg-amber-50" : ""}`}>
      <p className="text-xs font-medium text-tinta/60">{titulo}</p>
      <p className="mt-1 truncate text-xl font-bold tabular-nums">{valor}</p>
      <p className="text-xs text-tinta/50">{sub}</p>
    </Link>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Inicio />
    </AppShell>
  );
}
