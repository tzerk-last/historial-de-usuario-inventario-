"use client";

import { useEffect, useState } from "react";
import type { BaseDatos, Movimiento } from "@/lib/types";
import { fechaHora, haceCuanto } from "@/lib/format";
import { estilosMovimiento, Vacio } from "./ui";

export function ListaMovimientos({ db, movimientos }: { db: BaseDatos; movimientos: Movimiento[] }) {
  // Refresca los "hace X min" cada 30 s.
  const [, setTic] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTic((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!movimientos.length) return <Vacio>No hay movimientos todavía.</Vacio>;
  return (
    <ol className="tarjeta divide-y divide-linea overflow-hidden">
      {movimientos.map((m) => {
        const e = estilosMovimiento[m.tipo];
        const u = db.usuarios.find((x) => x.id === m.usuarioId);
        return (
          <li key={m.id} className="flex gap-3 px-4 py-3">
            <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${e.color}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-snug">{m.descripcion}</p>
              <p className="mt-0.5 text-xs text-tinta/55">
                <span className="font-semibold text-tinta/70">{e.txt}</span> · {u?.nombre ?? "—"} ·{" "}
                <time dateTime={m.fecha} title={fechaHora(m.fecha)}>{haceCuanto(m.fecha)}</time>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function EnVivo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
      </span>
      En vivo
    </span>
  );
}
