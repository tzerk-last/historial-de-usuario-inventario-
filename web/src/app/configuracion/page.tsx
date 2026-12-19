"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, Eye, RotateCcw, Save, Upload } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { Aviso, Encabezado } from "@/components/ui";
import { exportarRespaldo, guardarConfig, importarRespaldo, reiniciarDemo } from "@/lib/db";
import type { Configuracion as Cfg } from "@/lib/types";

function Configuracion() {
  const { db, usuario } = useApp();
  const router = useRouter();
  const [cfg, setCfg] = useState<Cfg>(db.config);
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  const campo = (k: keyof Cfg, label: string, full = false) => (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="etiqueta">{label}</label>
      <input className="campo" value={String(cfg[k])} onChange={(e) => setCfg({ ...cfg, [k]: k === "ivaPorcentaje" ? Number(e.target.value) : e.target.value })} />
    </div>
  );

  const descargar = () => {
    const blob = new Blob([exportarRespaldo()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `respaldo-inventario-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const cargar = async (file?: File) => {
    if (!file) return;
    try {
      importarRespaldo(usuario.id, await file.text());
      setMsg({ ok: true, txt: "Respaldo cargado." });
    } catch (e) {
      setMsg({ ok: false, txt: (e as Error).message });
    }
  };

  const primera = db.facturas[0];

  return (
    <div className="space-y-5">
      <Encabezado titulo="Configuración" volver="/mas/" />
      {msg && <Aviso tipo={msg.ok ? "ok" : "error"}>{msg.txt}</Aviso>}

      <section className="tarjeta space-y-3 p-4">
        <p className="font-semibold">Datos de la empresa (salen en la factura)</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {campo("empresa", "Razón social", true)}
          {campo("nit", "NIT")}
          {campo("telefono", "Teléfono")}
          {campo("direccion", "Dirección")}
          {campo("ciudad", "Ciudad")}
          {campo("email", "Correo", true)}
          {campo("prefijoFactura", "Prefijo de factura")}
          {campo("ivaPorcentaje", "IVA (%)")}
          <div className="sm:col-span-2">
            <label className="etiqueta">Nota al pie de la factura</label>
            <textarea className="campo min-h-24" value={cfg.notaFactura} onChange={(e) => setCfg({ ...cfg, notaFactura: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {primera ? (
            <Link href={`/factura/?id=${primera.id}`} className="btn-secundario">
              <Eye className="size-5" /> Ver factura
            </Link>
          ) : (
            <span />
          )}
          <button
            className="btn-primario"
            onClick={() => {
              try {
                guardarConfig(usuario.id, cfg);
                setMsg({ ok: true, txt: "Configuración guardada." });
              } catch (e) {
                setMsg({ ok: false, txt: (e as Error).message });
              }
            }}
          >
            <Save className="size-5" /> Guardar
          </button>
        </div>
      </section>

      <section className="tarjeta space-y-3 p-4">
        <p className="font-semibold">Respaldo de datos</p>
        <p className="text-sm text-tinta/60">
          En esta versión de demostración los datos se guardan solo en este navegador. Descarga un respaldo para pasarlos a otro equipo.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secundario" onClick={descargar}>
            <Download className="size-5" /> Descargar
          </button>
          <label className="btn-secundario cursor-pointer">
            <Upload className="size-5" /> Cargar
            <input type="file" accept="application/json" className="hidden" onChange={(e) => cargar(e.target.files?.[0])} />
          </label>
        </div>
      </section>

      <section className="tarjeta space-y-3 border-red-200 p-4">
        <p className="font-semibold text-red-800">Reiniciar demostración</p>
        <p className="text-sm text-tinta/60">Borra todo lo registrado en este navegador y vuelve a cargar los datos de ejemplo.</p>
        {confirmar ? (
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secundario" onClick={() => setConfirmar(false)}>
              Cancelar
            </button>
            <button
              className="btn-peligro"
              onClick={() => {
                reiniciarDemo();
                router.replace("/login/");
              }}
            >
              Sí, reiniciar
            </button>
          </div>
        ) : (
          <button className="btn w-full text-red-700 ring-1 ring-red-200" onClick={() => setConfirmar(true)}>
            <RotateCcw className="size-5" /> Reiniciar datos
          </button>
        )}
      </section>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell soloAdmin>
      <Configuracion />
    </AppShell>
  );
}
