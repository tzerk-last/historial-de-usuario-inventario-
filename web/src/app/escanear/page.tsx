"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Search, ShoppingCart, XCircle } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Escaner } from "@/components/escaner";
import { DetalleCaja } from "@/components/caja";
import { buscarCajaPorCodigo, normalizarCodigo, registrarEntrada, registrarSalida, unidadesCaja } from "@/lib/db";

type Modo = "consultar" | "entrada" | "salida";
type Resultado = { ok: boolean; texto: string; codigo: string; hora: string };

const motivos = ["Muestra para cliente", "Devolución a taller", "Mercancía defectuosa", "Traslado", "Otro"];

function Escanear() {
  const { db, usuario } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const modo = (params.get("modo") as Modo) || "consultar";
  const [codigo, setCodigo] = useState<string | null>(null);
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [motivo, setMotivo] = useState(motivos[0]);
  const [error, setError] = useState("");

  const caja = codigo ? db.cajas.find((c) => c.codigo === codigo) : undefined;

  const anotar = (ok: boolean, texto: string, codigo: string) =>
    setResultados((r) => [{ ok, texto, codigo, hora: new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) }, ...r].slice(0, 30));

  const alLeer = (texto: string) => {
    const cod = normalizarCodigo(texto);
    setError("");
    if (modo === "consultar") {
      if (!buscarCajaPorCodigo(cod)) {
        setCodigo(null);
        setError(`No se encontró ninguna caja con el código ${cod}.`);
        return;
      }
      setCodigo(cod);
      return;
    }
    try {
      const c = modo === "entrada" ? registrarEntrada(usuario.id, cod) : registrarSalida(usuario.id, cod, motivo);
      anotar(true, `${modo === "entrada" ? "Entró a bodega" : "Salida registrada"} · ${unidadesCaja(c)} u.`, cod);
    } catch (e) {
      navigator.vibrate?.([80, 60, 80]);
      anotar(false, (e as Error).message, cod);
    }
  };

  const cambiarModo = (m: Modo) => {
    setCodigo(null);
    setError("");
    setResultados([]);
    router.replace(m === "consultar" ? "/escanear/" : `/escanear/?modo=${m}`);
  };

  const accionDirecta = (fn: () => void) => {
    try {
      fn();
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 ring-1 ring-linea">
        {(
          [
            ["consultar", "Consultar", Search],
            ["entrada", "Entrada", ArrowDownToLine],
            ["salida", "Salida", ArrowUpFromLine],
          ] as const
        ).map(([m, txt, Icono]) => (
          <button
            key={m}
            onClick={() => cambiarModo(m)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition ${
              modo === m ? (m === "entrada" ? "bg-emerald-600 text-white" : m === "salida" ? "bg-stone-700 text-white" : "bg-marca text-white") : "text-tinta/60"
            }`}
          >
            <Icono className="size-4" /> {txt}
          </button>
        ))}
      </div>

      <p className="text-sm text-tinta/70">
        {modo === "consultar" && "Escanea una caja para ver qué contiene, dónde está y su historial."}
        {modo === "entrada" && "Cada caja que escanees entra a bodega y suma al inventario. Puedes escanear varias seguidas."}
        {modo === "salida" && "Cada caja que escanees sale de bodega con el motivo elegido. Para vender, usa Nueva venta."}
      </p>

      {modo === "salida" && (
        <div>
          <label className="etiqueta">Motivo de la salida</label>
          <select className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            {motivos.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
      )}

      <Escaner onCodigo={alLeer} pausado={modo === "consultar" && !!caja} />

      {error && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-3 text-sm text-red-900">
          <XCircle className="size-5 shrink-0" /> {error}
        </p>
      )}

      {modo === "consultar" && caja && (
        <div className="space-y-3">
          <DetalleCaja db={db} caja={caja} conHistorial />
          <div className="grid gap-2">
            {caja.estado === "empacada" && (
              <button className="btn bg-emerald-600 text-white" onClick={() => accionDirecta(() => registrarEntrada(usuario.id, caja.codigo))}>
                <ArrowDownToLine className="size-5" /> Dar entrada a bodega
              </button>
            )}
            {caja.estado === "en_bodega" && (
              <>
                <Link href={`/ventas/nueva/?c=${caja.codigo}`} className="btn bg-sky-600 text-white">
                  <ShoppingCart className="size-5" /> Vender esta caja
                </Link>
                <button className="btn-secundario" onClick={() => cambiarModo("salida")}>
                  <ArrowUpFromLine className="size-5" /> Registrar salida sin venta
                </button>
              </>
            )}
            <button className="btn-secundario" onClick={() => setCodigo(null)}>
              Escanear otra caja
            </button>
          </div>
        </div>
      )}

      {modo !== "consultar" && resultados.length > 0 && (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-tinta/50">Escaneadas en esta sesión</h2>
            <span className="text-sm text-tinta/60">{resultados.filter((r) => r.ok).length} correctas</span>
          </div>
          <ul className="space-y-2">
            {resultados.map((r, i) => (
              <li key={i} className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${r.ok ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
                {r.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-red-700" />}
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-bold">{r.codigo}</p>
                  <p className="text-sm">{r.texto}</p>
                </div>
                <span className="text-xs text-tinta/50">{r.hora}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Escanear />
    </AppShell>
  );
}
